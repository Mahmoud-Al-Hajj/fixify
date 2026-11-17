import { makeAutoObservable, runInAction } from 'mobx';

import type { IntakeDiagnosis, IntakeMessage } from '@/api/intake';
import {
  listRequests,
  type IssueCard,
  type ListedRequest,
  type RequestVisit,
  type ServiceRequest,
} from '@/api/requests';
import { PullState } from '@/helpers/PullState';
import { toUserMessage } from '@/lib/apiClient';
import { isOnDate, isWallClock } from '@/lib/dateTime';
import {
  AI_STATUS,
  CONFIDENCE,
  isEnumValue,
  ITEM_SOURCE,
  MESSAGE_SENDER,
  PRICE_STATUS,
  REQUEST_ACTOR_ROLE,
  REQUEST_STATUS,
  SERVICE_TYPE,
  VISIT_STATUS,
  type RequestActorRole,
  type RequestStatus,
} from '@/lib/enums';
import { waitsOnYou } from '@/lib/jobStatus';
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

function isWellFormedDiagnosis(diagnosis: IntakeDiagnosis): boolean {
  return (
    isEnumValue(CONFIDENCE, diagnosis.confidence) &&
    isEnumValue(SERVICE_TYPE, diagnosis.serviceType)
  );
}

function isWellFormedMessage(message: IntakeMessage): boolean {
  return isEnumValue(MESSAGE_SENDER, message.sender) && isWallClock(message.createdAt);
}

// A job's issue card, as both job stores load it with the job.
export function isWellFormedBrief(brief: IssueCard): boolean {
  return (
    (brief.aiStatus === null || isEnumValue(AI_STATUS, brief.aiStatus)) &&
    (brief.diagnosis === null || isWellFormedDiagnosis(brief.diagnosis)) &&
    brief.messages.every(isWellFormedMessage) &&
    brief.items.every(
      (item) =>
        isEnumValue(ITEM_SOURCE, item.source) &&
        (item.estimatedUnitPrice === null || isPrice(item.estimatedUnitPrice)),
    )
  );
}

function isWellFormedListed(request: ListedRequest): boolean {
  return (
    isWellFormedRequest(request) &&
    (request.nextVisit === null || isWellFormedVisit(request.nextVisit))
  );
}

// Where a job sits in a list: still waiting on a first answer, booked or under
// way, or finished one way or another. The provider's pending jobs split in
// two: To do needs their quote, Waiting has one sent and waits on the
// customer. The customer's Requests keep both, since a quote is their move.
export type JobGroupKey = 'toDo' | 'waiting' | 'booked' | 'past';

const GROUP_OF: Record<RequestStatus, Exclude<JobGroupKey, 'waiting'>> = {
  [REQUEST_STATUS.PENDING]: 'toDo',
  [REQUEST_STATUS.SCHEDULED]: 'booked',
  [REQUEST_STATUS.IN_PROGRESS]: 'booked',
  [REQUEST_STATUS.COMPLETED]: 'past',
  [REQUEST_STATUS.REJECTED]: 'past',
  [REQUEST_STATUS.CANCELLED]: 'past',
};

// Each role's tabs, in order.
export const JOB_GROUPS: Record<RequestActorRole, readonly JobGroupKey[]> = {
  [REQUEST_ACTOR_ROLE.CUSTOMER]: ['toDo', 'booked', 'past'],
  [REQUEST_ACTOR_ROLE.PROVIDER]: ['toDo', 'waiting', 'booked', 'past'],
};

function groupOf(job: ListedRequest, role: RequestActorRole | null): JobGroupKey {
  const group = GROUP_OF[job.status];
  return group === 'toDo' &&
    role === REQUEST_ACTOR_ROLE.PROVIDER &&
    job.priceStatus === PRICE_STATUS.PROPOSED
    ? 'waiting'
    : group;
}

type Compare = (a: ListedRequest, b: ListedRequest) => number;

// Jobs that match come first; the rest keep their order.
function matchesFirst(matches: (job: ListedRequest) => boolean): Compare {
  return (a, b) => Number(matches(b)) - Number(matches(a));
}

// The next visit's start, soonest first, jobs without one last. Wall-clock
// strings of one fixed format, so they compare as text.
const bySoonestVisit: Compare = (a, b) => {
  const left = a.nextVisit?.scheduledStart ?? null;
  const right = b.nextVisit?.scheduledStart ?? null;
  if (left === right) return 0;
  if (left === null) return 1;
  if (right === null) return -1;
  return left < right ? -1 : 1;
};

const underWayFirst = matchesFirst((job) => job.status === REQUEST_STATUS.IN_PROGRESS);

// The user's move first. To do: an urgent request for the provider (every
// one there is their turn), a quote to answer for the customer. Booked: a new
// price to answer, then under way, then the soonest visit. Past keeps the
// server's newest first. Ties keep the server's order.
function orderFor(group: JobGroupKey, role: RequestActorRole | null): Compare | null {
  if (role === null || (group !== 'toDo' && group !== 'booked')) return null;
  const yourTurnFirst = matchesFirst((job) => waitsOnYou(job, role));
  if (group === 'booked') {
    return (a, b) => yourTurnFirst(a, b) || underWayFirst(a, b) || bySoonestVisit(a, b);
  }
  return role === REQUEST_ACTOR_ROLE.PROVIDER ? matchesFirst((job) => job.isUrgent) : yourTurnFirst;
}

export interface JobCounts {
  toDo: number;
  waiting: number;
  booked: number;
}

// The signed-in user's jobs from one side, newest first: the customer's Jobs
// tab, or the provider's inbox. The screen says which. User-scoped, so it is
// cleared on sign-out.
export class JobsStore {
  requests: ListedRequest[] = [];
  role: RequestActorRole | null = null;
  isLoading = false;
  readonly pull = new PullState();
  hasLoaded = false;
  error: string | null = null;
  // The jobs tab showing; it always opens on To do.
  selectedGroup: JobGroupKey = 'toDo';
  // Only the newest load may write its result.
  private loadSeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq'>(this, { loadSeq: false });
  }

  // Until load() runs on focus, the store may still hold the other side.
  hasJobsFor(role: RequestActorRole): boolean {
    return this.role === role && this.hasLoaded;
  }

  // Loaded and there are no jobs.
  get isEmpty(): boolean {
    return this.hasLoaded && this.requests.length === 0;
  }

  // The jobs in the group whose tab is chosen, in that group's order.
  get selectedJobs(): ListedRequest[] {
    const jobs = this.requests.filter((job) => groupOf(job, this.role) === this.selectedGroup);
    const order = orderFor(this.selectedGroup, this.role);
    return order === null ? jobs : jobs.sort(order);
  }

  // The chosen tab stays chosen across visits and reloads, until sign-out.
  setSelectedGroup(group: JobGroupKey): void {
    this.selectedGroup = group;
  }

  get counts(): JobCounts {
    const count = (group: JobGroupKey) =>
      this.requests.filter((job) => groupOf(job, this.role) === group).length;
    return { toDo: count('toDo'), waiting: count('waiting'), booked: count('booked') };
  }

  // How many jobs wait on this side, for their tab's badge. Zero before a
  // load and after sign-out.
  get yourTurnCount(): number {
    const { role } = this;
    if (role === null) return 0;
    return this.requests.filter((job) => waitsOnYou(job, role)).length;
  }

  // How many booked or under-way jobs have their next visit on `day`, for the
  // provider's "Today: …" line. The list holds only each job's next open
  // visit, so a visit already done drops out and two on one job count once.
  // A method, not a getter: it reads the phone's date when called.
  visitsOn(day: Date = new Date()): number {
    return this.bookedOn(day).length;
  }

  // The provider home's next-visit card: of those jobs, the one under way,
  // else the soonest visit. Null on a day with none. A method, as visitsOn.
  nextVisitOn(day: Date = new Date()): ListedRequest | null {
    const jobs = this.bookedOn(day);
    jobs.sort((a, b) => underWayFirst(a, b) || bySoonestVisit(a, b));
    return jobs[0] ?? null;
  }

  private bookedOn(day: Date): ListedRequest[] {
    return this.requests.filter(
      (job) =>
        groupOf(job, this.role) === 'booked' &&
        job.nextVisit !== null &&
        isOnDate(job.nextVisit.scheduledStart, day),
    );
  }

  // The one job Home leads with: the user's move first, then a job under way,
  // then the soonest booked visit; ties keep the server's order. Null when
  // nothing is booked or waits on them: a request still waiting for its quote
  // doesn't count, nor does a finished job.
  get upNext(): ListedRequest | null {
    const { role } = this;
    if (role === null) return null;
    const yourTurn = (job: ListedRequest) => waitsOnYou(job, role);
    const yourTurnFirst = matchesFirst(yourTurn);
    const jobs = this.requests.filter((job) => yourTurn(job) || groupOf(job, role) === 'booked');
    jobs.sort((a, b) => yourTurnFirst(a, b) || underWayFirst(a, b) || bySoonestVisit(a, b));
    return jobs[0] ?? null;
  }

  // Runs on every focus and on pull-to-refresh. The other side's list starts
  // from empty, so one role's jobs never show under the other.
  async load(role: RequestActorRole): Promise<void> {
    if (role !== this.role) {
      this.role = role;
      this.clearRequests();
      // The other side may not have the chosen tab (Waiting is the provider's).
      this.selectedGroup = 'toDo';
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
    this.selectedGroup = 'toDo';
  }

  private clearRequests(): void {
    this.requests = [];
    this.hasLoaded = false;
  }
}

export const jobsStore = new JobsStore();
authStore.onSignOut(() => jobsStore.reset());
