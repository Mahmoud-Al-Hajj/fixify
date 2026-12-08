import { makeAutoObservable, runInAction } from 'mobx';

import { listProviderSlots, type Slot } from '@/api/providers';
import { conflictingRequestId, proposeVisitTime } from '@/api/requests';
import { LeavingSubmit } from '@/helpers/LeavingSubmit';
import { PullState } from '@/helpers/PullState';
import { ApiError, toUserMessage } from '@/lib/apiClient';
import { PROPOSE_WINDOW_CLOSED_MESSAGE } from '@/lib/cancelWindow';
import { CONFLICT_CODE } from '@/lib/enums';
import { authStore } from '@/stores/auth/AuthStore';
import { OWN_BOOKING_MESSAGE } from '@/stores/booking/BookingFormStore';
import { TIME_REFUSED_MESSAGE } from '@/stores/jobs/JobStore';
import {
  clashingStarts,
  groupSlotsByDay,
  isWellFormedSlot,
  pickShownDay,
  pickShownTimes,
  type ShownTimes,
  slotClash,
  slotDate,
  type SlotDay,
} from '@/stores/booking/ProviderProfileStore';

export const TIME_NOT_SENT_MESSAGE =
  'This visit changed, so no new time was sent. Go back to see it.';

// A 400 is a time gone stale since it was listed: passed, or outside the
// provider's hours by now (fixify-server src/libraries/visits.ts proposeReschedule). A
// 409 is another proposal already open, the job moved on, or another write
// first (visit-rules.ts assertRescheduleAction). CUSTOMER_TIME_CONFLICT: the
// customer has another booking then; only the customer is told which, so the
// provider reads the server's text.
function submitErrorMessage(err: unknown): string {
  if (conflictingRequestId(err) !== null) return OWN_BOOKING_MESSAGE;
  if (err instanceof ApiError) {
    if (err.status === 400) return TIME_REFUSED_MESSAGE;
    // Inside the cancel window no new time can be proposed (fixify-server
    // src/libraries/visit-rules.ts assertRescheduleAction).
    if (err.code === CONFLICT_CODE.CANCEL_WINDOW_CLOSED) return PROPOSE_WINDOW_CLOSED_MESSAGE;
    if (err.code === CONFLICT_CODE.CUSTOMER_TIME_CONFLICT) return toUserMessage(err);
    if (
      err.status === 409 &&
      (err.code === CONFLICT_CODE.CONFLICT || err.code === CONFLICT_CODE.INVALID_TRANSITION)
    ) {
      return TIME_NOT_SENT_MESSAGE;
    }
  }
  return toUserMessage(err);
}

// What one visit is being opened for: the job, the visit, whose slots, the
// visit's length (a new time keeps it) and its current start.
export interface RescheduleTarget {
  jobId: string;
  visitId: string;
  providerId: string;
  durationMinutes: number;
  currentStart: string;
}

// A new time for the next visit, on either side: one of the times the server
// offers at the visit's length, sent once and never retried. The job screen
// shows the proposal when it refetches on focus. User-scoped, so it is
// cleared on sign-out.
export class RescheduleFormStore {
  target: RescheduleTarget | null = null;
  slots: Slot[] = [];
  slotsLoading = false;
  slotsLoaded = false;
  readonly pull = new PullState();
  loadError: string | null = null;
  // The server refused slots because the provider paused new jobs.
  notAccepting = false;
  selectedStart: string | null = null;
  // The day being looked at; see shownDay.
  selectedDate: string | null = null;
  // The day whose times are all shown; another day starts collapsed.
  expandedDate: string | null = null;
  readonly saving = new LeavingSubmit();
  submitError: string | null = null;
  // Only the newest load or submit may write its result.
  private loadSeq = 0;
  private submitSeq = 0;
  // The server took the chosen time.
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

  // The times offered, less the visit's own: moving it there changes nothing.
  get offered(): Slot[] {
    const current = this.target?.currentStart;
    return this.slots.filter(({ start }) => start !== current);
  }

  get slotsByDay(): SlotDay[] {
    return groupSlotsByDay(this.offered);
  }

  get shownDay(): SlotDay | null {
    return pickShownDay(this.slotsByDay, this.selectedDate);
  }

  get shownTimes(): ShownTimes {
    const day = this.shownDay;
    return pickShownTimes(day, day?.date === this.expandedDate, this.selectedStart);
  }

  get isSlotsEmpty(): boolean {
    return this.slotsLoaded && this.offered.length === 0;
  }

  // A failed reload keeps the old list in `slots`; none of it can be sent.
  get hasTimes(): boolean {
    return !this.notAccepting && this.loadError === null && this.offered.length > 0;
  }

  get selectedSlot(): Slot | null {
    return this.offered.find(({ start }) => start === this.selectedStart) ?? null;
  }

  get hasSelection(): boolean {
    return this.selectedSlot !== null;
  }

  // Times on the customer's other bookings (the server marks only the
  // caller's, so a provider sees none). This visit's own job never clashes.
  get clashingStarts(): ReadonlySet<string> {
    return clashingStarts(this.offered, this.target?.jobId ?? null);
  }

  // The other booking the chosen time clashes with: the footer offers it in
  // place of proposing a time the server would refuse.
  get selectedClash(): string | null {
    const { selectedSlot, target } = this;
    return selectedSlot === null || target === null ? null : slotClash(selectedSlot, target.jobId);
  }

  // Why the button is off: there are times, none picked yet.
  get showsPickHint(): boolean {
    return this.hasTimes && !this.hasSelection;
  }

  // A refused time can leave no times to pick; its error still shows.
  get showsFooter(): boolean {
    return this.submitError !== null || this.hasTimes;
  }

  isFor(jobId: string | null): boolean {
    return jobId !== null && this.target?.jobId === jobId;
  }

  // Runs on every focus. The same visit keeps what was chosen, while offered
  // and not yet sent.
  open(target: RescheduleTarget): Promise<void> {
    const { target: was } = this;
    if (
      was === null ||
      was.jobId !== target.jobId ||
      was.visitId !== target.visitId ||
      was.durationMinutes !== target.durationMinutes ||
      was.currentStart !== target.currentStart
    ) {
      this.clear();
    }
    if (this.sent) {
      this.sent = false;
      this.selectedStart = null;
    }
    this.target = target;
    this.saving.open();
    this.submitError = null;
    return this.loadSlots();
  }

  selectSlot(start: string): void {
    if (this.offered.some((slot) => slot.start === start)) {
      this.selectedStart = start;
      this.selectedDate = slotDate(start);
    }
  }

  // Another day drops a time chosen on the one before, so the button never
  // sends a time that isn't on screen.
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
    const { target } = this;
    if (target === null) return;
    const seq = ++this.loadSeq;
    this.slotsLoading = true;
    this.loadError = null;
    try {
      const { slots } = await listProviderSlots(target.providerId, target.durationMinutes);
      if (seq !== this.loadSeq) return;
      if (!slots.every(isWellFormedSlot)) {
        throw new Error('GET /providers/:id/slots returned a malformed time');
      }
      runInAction(() => {
        this.slots = slots;
        this.slotsLoaded = true;
        this.notAccepting = false;
        if (this.selectedSlot === null) this.selectedStart = null;
      });
    } catch (err) {
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        // Nothing shown can be sent while the slots failed.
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

  // True when the server took the new time.
  async submit(): Promise<boolean> {
    const { target, selectedSlot } = this;
    if (target === null || selectedSlot === null || this.isSubmitting) return false;
    const seq = ++this.submitSeq;
    this.saving.begin();
    this.submitError = null;
    try {
      await proposeVisitTime(target.jobId, target.visitId, { start: selectedSlot.start });
      this.saving.succeeded();
      if (seq !== this.submitSeq) return false;
      // The screen leaves as it is (LeavingSubmit); the next open() drops the
      // sent time.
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
      // The time went stale, or became the customer's other booking since it
      // was listed: show what is offered now, marks included.
      if ((err instanceof ApiError && err.status === 400) || conflictingRequestId(err) !== null) {
        await this.loadSlots();
      }
      runInAction(() => {
        this.saving.failed();
      });
      return false;
    }
  }

  reset(): void {
    this.loadSeq++;
    this.submitSeq++;
    this.target = null;
    this.saving.reset();
    this.clear();
  }

  private clear(): void {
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

export const rescheduleFormStore = new RescheduleFormStore();
authStore.onSignOut(() => rescheduleFormStore.reset());
