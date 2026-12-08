import { makeAutoObservable, runInAction } from 'mobx';

import { listProviderSlots, type Slot } from '@/api/providers';
import { addFollowUpVisit } from '@/api/requests';
import { LeavingSubmit } from '@/helpers/LeavingSubmit';
import { PullState } from '@/helpers/PullState';
import { ApiError, toUserMessage } from '@/lib/apiClient';
import { CONFLICT_CODE } from '@/lib/enums';
import { authStore } from '@/stores/auth/AuthStore';
import {
  DEFAULT_DURATION,
  groupSlotsByDay,
  isWellFormedSlot,
  pickShownDay,
  pickShownTimes,
  type ShownTimes,
  slotDate,
  type SlotDay,
  type SlotDuration,
} from '@/stores/booking/ProviderProfileStore';

// A 409 CONFLICT is an overlap or another write first; the server's code
// doesn't say which, so the copy covers both.
export const FOLLOW_UP_CONFLICT_MESSAGE =
  'That time was just taken, or the job changed. Pick another time, or go back to see the job.';
export const FOLLOW_UP_NOT_ADDED_MESSAGE =
  "This job changed, so the visit wasn't added. Go back to see it.";

function isConflict(err: unknown): boolean {
  return err instanceof ApiError && err.status === 409 && err.code === CONFLICT_CODE.CONFLICT;
}

function submitErrorMessage(err: unknown): string {
  if (isConflict(err)) return FOLLOW_UP_CONFLICT_MESSAGE;
  return err instanceof ApiError &&
    err.status === 409 &&
    err.code === CONFLICT_CODE.INVALID_TRANSITION
    ? FOLLOW_UP_NOT_ADDED_MESSAGE
    : toUserMessage(err);
}

// The next visit a provider is booking on a job under way: how long, and one
// of the times the server offers for that length. Sent once, never retried;
// the job screen shows the result when it refetches on focus. User-scoped, so
// it is cleared on sign-out.
export class FollowUpFormStore {
  jobId: string | null = null;
  providerId: string | null = null;
  durationMinutes: SlotDuration = DEFAULT_DURATION;
  slots: Slot[] = [];
  slotsLoading = false;
  slotsLoaded = false;
  readonly pull = new PullState();
  loadError: string | null = null;
  // The server refused slots because the provider paused new jobs.
  notAccepting = false;
  selectedStart: string | null = null;
  // The day the provider is looking at; see shownDay.
  selectedDate: string | null = null;
  // The day whose times are all shown; another day starts collapsed.
  expandedDate: string | null = null;
  readonly saving = new LeavingSubmit();
  submitError: string | null = null;
  // Only the newest load or submit may write its result.
  private loadSeq = 0;
  private submitSeq = 0;
  // The server booked the chosen time.
  private sent = false;

  constructor() {
    makeAutoObservable<this, 'loadSeq' | 'submitSeq' | 'sent'>(this, {
      loadSeq: false,
      submitSeq: false,
      sent: false,
    });
  }

  get isSubmitting(): boolean {
    return this.saving.isSubmitting;
  }

  get slotsByDay(): SlotDay[] {
    return groupSlotsByDay(this.slots);
  }

  get shownDay(): SlotDay | null {
    return pickShownDay(this.slotsByDay, this.selectedDate);
  }

  get shownTimes(): ShownTimes {
    const day = this.shownDay;
    return pickShownTimes(day, day?.date === this.expandedDate, this.selectedStart);
  }

  get isSlotsEmpty(): boolean {
    return this.slotsLoaded && this.slots.length === 0;
  }

  // A failed reload keeps the old list in `slots`; none of it can be booked.
  get hasTimes(): boolean {
    return !this.notAccepting && this.loadError === null && this.slots.length > 0;
  }

  get selectedSlot(): Slot | null {
    return this.slots.find(({ start }) => start === this.selectedStart) ?? null;
  }

  get hasSelection(): boolean {
    return this.selectedSlot !== null;
  }

  // Why the button is off: there are times, none picked yet.
  get showsPickHint(): boolean {
    return this.hasTimes && !this.hasSelection;
  }

  // A refused booking can leave no times to pick; its error still shows.
  get showsFooter(): boolean {
    return this.submitError !== null || this.hasTimes;
  }

  // Runs on every focus. The same job keeps what was chosen, while it's
  // offered and not yet booked.
  open(jobId: string, providerId: string): Promise<void> {
    if (jobId !== this.jobId) {
      this.clear();
      this.jobId = jobId;
    }
    if (this.sent) {
      this.sent = false;
      this.selectedStart = null;
    }
    this.providerId = providerId;
    this.saving.open();
    this.submitError = null;
    return this.loadSlots();
  }

  // A new length is a new list, so no time stays chosen.
  setDuration(durationMinutes: SlotDuration): Promise<void> {
    this.durationMinutes = durationMinutes;
    this.slots = [];
    this.slotsLoaded = false;
    this.selectedStart = null;
    this.selectedDate = null;
    this.expandedDate = null;
    return this.loadSlots();
  }

  selectSlot(start: string): void {
    if (this.slots.some((slot) => slot.start === start)) {
      this.selectedStart = start;
      this.selectedDate = slotDate(start);
    }
  }

  // Another day drops a time chosen on the one before, so the button never
  // books a time that isn't on screen.
  selectDay(date: string): void {
    this.selectedDate = date;
    if (this.selectedStart !== null && slotDate(this.selectedStart) !== date) {
      this.selectedStart = null;
    }
  }

  showAllTimes(): void {
    this.expandedDate = this.shownDay?.date ?? null;
  }

  async loadSlots(): Promise<void> {
    const { providerId, durationMinutes } = this;
    if (providerId === null) return;
    const seq = ++this.loadSeq;
    this.slotsLoading = true;
    this.loadError = null;
    try {
      const { slots } = await listProviderSlots(providerId, durationMinutes);
      if (seq !== this.loadSeq) return;
      if (!slots.every(isWellFormedSlot)) {
        throw new Error('GET /providers/:id/slots returned a malformed time');
      }
      runInAction(() => {
        this.slots = slots;
        this.slotsLoaded = true;
        this.notAccepting = false;
        if (!slots.some(({ start }) => start === this.selectedStart)) {
          this.selectedStart = null;
        }
      });
    } catch (err) {
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        // Nothing shown can be booked while the slots failed.
        this.selectedStart = null;
        this.notAccepting = err instanceof ApiError && err.status === 409;
        if (!this.notAccepting) this.loadError = toUserMessage(err);
      });
    } finally {
      if (seq === this.loadSeq) {
        runInAction(() => {
          this.slotsLoading = false;
        });
      }
    }
  }

  // True when the server booked the visit.
  async submit(): Promise<boolean> {
    const { jobId: id, durationMinutes, selectedSlot } = this;
    if (id === null || selectedSlot === null || this.isSubmitting) return false;
    const seq = ++this.submitSeq;
    this.saving.begin();
    this.submitError = null;
    try {
      await addFollowUpVisit(id, { start: selectedSlot.start, durationMinutes });
      this.saving.succeeded();
      if (seq !== this.submitSeq) return false;
      // The screen leaves as it is (LeavingSubmit); the next open() drops the
      // booked time.
      this.sent = true;
      return true;
    } catch (err) {
      if (seq !== this.submitSeq) {
        this.saving.failed();
        return false;
      }
      runInAction(() => {
        this.submitError = submitErrorMessage(err);
      });
      // The time may be gone: show what is still offered.
      if (isConflict(err)) await this.loadSlots();
      runInAction(() => {
        this.saving.failed();
      });
      return false;
    }
  }

  reset(): void {
    this.loadSeq++;
    this.submitSeq++;
    this.jobId = null;
    this.saving.reset();
    this.clear();
  }

  private clear(): void {
    this.providerId = null;
    this.durationMinutes = DEFAULT_DURATION;
    this.slots = [];
    this.slotsLoading = false;
    this.slotsLoaded = false;
    this.loadError = null;
    this.notAccepting = false;
    this.selectedStart = null;
    this.selectedDate = null;
    this.expandedDate = null;
    this.sent = false;
    this.submitError = null;
  }
}

export const followUpFormStore = new FollowUpFormStore();
authStore.onSignOut(() => followUpFormStore.reset());
