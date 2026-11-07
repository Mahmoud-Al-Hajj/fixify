import { makeAutoObservable, runInAction } from 'mobx';

import { getRequestTimeline, type EventEntry } from '@/api/requests';
import { toUserMessage } from '@/lib/apiClient';
import { isWallClock } from '@/lib/dateTime';
import { isEnumValue, REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { authStore } from '@/stores/AuthStore';

// An unknown type is kept and shown as a generic entry; a malformed time or
// actor is a bug to surface.
function isWellFormedEntry(entry: EventEntry): boolean {
  return (
    isWallClock(entry.at) && (entry.actor === null || isEnumValue(REQUEST_ACTOR_ROLE, entry.actor))
  );
}

// One job's history, oldest first, for either side's job screen. Fetched on
// every visit and on pull, and again by JobStore and ProviderJobStore after
// each action they refetch the job for. What shows is what the server
// returned. User-scoped, so it is cleared on sign-out.
export class JobTimelineStore {
  jobId: string | null = null;
  entries: EventEntry[] = [];
  isLoading = false;
  error: string | null = null;
  // Only the newest load may write its result.
  private loadSeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq'>(this, { loadSeq: false });
  }

  // Nothing to show: loaded with no events and no error.
  get isEmpty(): boolean {
    return !this.isLoading && this.error === null && this.entries.length === 0;
  }

  // Runs on every focus. Another job starts from nothing.
  open(jobId: string): Promise<void> {
    if (jobId !== this.jobId) {
      this.clear();
      this.jobId = jobId;
    }
    return this.load();
  }

  async load(): Promise<void> {
    const id = this.jobId;
    if (id === null) return;
    const seq = ++this.loadSeq;
    this.isLoading = true;
    this.error = null;
    try {
      const { timeline } = await getRequestTimeline(id);
      if (seq !== this.loadSeq) return;
      if (!timeline.every(isWellFormedEntry)) {
        throw new Error('GET /requests/:id/timeline returned a malformed time or actor');
      }
      runInAction(() => {
        this.entries = timeline;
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

  // After an action on this job; another job's screen is left alone.
  reloadFor(jobId: string): void {
    if (jobId === this.jobId) void this.load();
  }

  reset(): void {
    this.loadSeq++;
    this.jobId = null;
    this.clear();
  }

  private clear(): void {
    this.entries = [];
    this.isLoading = false;
    this.error = null;
  }
}

export const jobTimelineStore = new JobTimelineStore();
authStore.onSignOut(() => jobTimelineStore.reset());
