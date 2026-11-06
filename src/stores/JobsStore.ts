import { makeAutoObservable, runInAction } from 'mobx';

import {
  listRequests,
  type ListedRequest,
  type RequestVisit,
  type ServiceRequest,
} from '@/api/requests';
import { toUserMessage } from '@/lib/apiClient';
import { isWallClock } from '@/lib/dateTime';
import {
  isEnumValue,
  PRICE_STATUS,
  REQUEST_ACTOR_ROLE,
  REQUEST_STATUS,
  VISIT_STATUS,
  type RequestActorRole,
  type RequestStatus,
} from '@/lib/enums';
import { isPrice } from '@/lib/price';
import { authStore } from '@/stores/AuthStore';

function isTimeOrNull(value: string | null): boolean {
  return value === null || isWallClock(value);
}

function isPriceOrNull(value: string | null): boolean {
  return value === null || isPrice(value);
}

// Checked when a response arrives, so an unknown status, or a price or time
// the formatters would refuse, becomes the store's error instead of a raw
// value or a throw while rendering. Shared with JobStore.
export function isWellFormedVisit(visit: RequestVisit): boolean {
  return (
    isEnumValue(VISIT_STATUS, visit.status) &&
    isWallClock(visit.scheduledStart) &&
    isWallClock(visit.scheduledEnd) &&
    isTimeOrNull(visit.actualStart) &&
    isTimeOrNull(visit.proposedStart) &&
    (visit.proposedBy === null || isEnumValue(REQUEST_ACTOR_ROLE, visit.proposedBy))
  );
}

export function isWellFormedRequest(request: ServiceRequest): boolean {
  return (
    isEnumValue(REQUEST_STATUS, request.status) &&
    isEnumValue(PRICE_STATUS, request.priceStatus) &&
    isPriceOrNull(request.price) &&
    isPriceOrNull(request.revisedPrice) &&
    isWallClock(request.createdAt) &&
    isTimeOrNull(request.requestedStart) &&
    isTimeOrNull(request.paidAt) &&
    isTimeOrNull(request.respondedAt) &&
    isTimeOrNull(request.completedAt)
  );
}

function isWellFormedListed(request: ListedRequest): boolean {
  return (
    isWellFormedRequest(request) &&
    (request.nextVisit === null || isWellFormedVisit(request.nextVisit))
  );
}

// Where a job sits in a list: still waiting on a first answer, booked or under
// way, or finished one way or another.
export type JobGroupKey = 'toDo' | 'booked' | 'past';

const GROUP_OF: Record<RequestStatus, JobGroupKey> = {
  [REQUEST_STATUS.PENDING]: 'toDo',
  [REQUEST_STATUS.SCHEDULED]: 'booked',
  [REQUEST_STATUS.IN_PROGRESS]: 'booked',
  [REQUEST_STATUS.COMPLETED]: 'past',
  [REQUEST_STATUS.REJECTED]: 'past',
  [REQUEST_STATUS.CANCELLED]: 'past',
};

const GROUP_ORDER: readonly JobGroupKey[] = ['toDo', 'booked', 'past'];

// Shaped for SectionList: `data` holds the group's jobs, newest first.
export interface JobGroup {
  key: JobGroupKey;
  data: ListedRequest[];
}

export interface JobCounts {
  toDo: number;
  booked: number;
  completed: number;
}

// The signed-in user's jobs from one side, newest first: the customer's Jobs
// tab, or the provider's inbox. The screen says which. User-scoped, so it is
// cleared on sign-out.
export class JobsStore {
  requests: ListedRequest[] = [];
  role: RequestActorRole | null = null;
  isLoading = false;
  hasLoaded = false;
  error: string | null = null;
  // Only the newest load may write its result.
  private loadSeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq'>(this, { loadSeq: false });
  }

  // Loaded and there are no jobs.
  get isEmpty(): boolean {
    return this.hasLoaded && this.requests.length === 0;
  }

  // The jobs in their groups, in a fixed order; a group with no jobs is left
  // out.
  get groups(): JobGroup[] {
    return GROUP_ORDER.map((key) => ({
      key,
      data: this.requests.filter((job) => GROUP_OF[job.status] === key),
    })).filter((group) => group.data.length > 0);
  }

  get counts(): JobCounts {
    const count = (matches: (job: ListedRequest) => boolean) =>
      this.requests.filter(matches).length;
    return {
      toDo: count((job) => GROUP_OF[job.status] === 'toDo'),
      booked: count((job) => GROUP_OF[job.status] === 'booked'),
      completed: count((job) => job.status === REQUEST_STATUS.COMPLETED),
    };
  }

  // Runs on every focus and on pull-to-refresh. The other side's list starts
  // from empty, so one role's jobs never show under the other.
  async load(role: RequestActorRole): Promise<void> {
    if (role !== this.role) {
      this.role = role;
      this.clearRequests();
    }
    const seq = ++this.loadSeq;
    this.isLoading = true;
    this.error = null;
    try {
      const { requests } = await listRequests(role);
      if (seq !== this.loadSeq) return;
      if (!requests.every(isWellFormedListed)) {
        throw new Error('GET /requests returned an unknown status or a malformed price or time');
      }
      runInAction(() => {
        this.requests = requests;
        this.hasLoaded = true;
      });
    } catch (err) {
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        this.error = toUserMessage(err);
      });
    } finally {
      if (seq === this.loadSeq) {
        runInAction(() => {
          this.isLoading = false;
        });
      }
    }
  }

  reset(): void {
    this.loadSeq++;
    this.role = null;
    this.clearRequests();
    this.isLoading = false;
    this.error = null;
  }

  private clearRequests(): void {
    this.requests = [];
    this.hasLoaded = false;
  }
}

export const jobsStore = new JobsStore();
authStore.onSignOut(() => jobsStore.reset());
