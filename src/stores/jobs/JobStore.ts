import { makeAutoObservable, runInAction } from 'mobx';

import {
  intakeAudioSource,
  intakePhotoSource,
  type IntakeDiagnosis,
  type IntakeMessage,
  type IntakePhoto,
} from '@/api/intake';
import {
  acceptQuote,
  acceptVisitTime,
  cancelRequest,
  changeRequestedStart,
  conflictingRequestId,
  declineQuote,
  declineVisitTime,
  getIssueCard,
  getRequest,
  withdrawVisitTime,
  type IssueCard,
  type RequestDetails,
  type RequestItem,
  type RequestVisit,
} from '@/api/requests';
import type { VoiceNoteView } from '@/components/ui/VoiceNote';
import { AudioPlayback } from '@/helpers/AudioPlayback';
import { CancelChoice } from '@/helpers/CancelChoice';
import { PullState } from '@/helpers/PullState';
import { ApiError, toUserMessage } from '@/lib/apiClient';
import { addVisitToCalendar, CALENDAR_ERROR_MESSAGE } from '@/lib/calendar';
import { cancelPrompt, type CancelPrompt } from '@/lib/cancelText';
import { CANCEL_WINDOW_CLOSED_MESSAGE } from '@/lib/cancelWindow';
import { formatDay, formatTime, hasPassed, minutesBetween } from '@/lib/dateTime';
import { detailState, type DetailState } from '@/lib/detailState';
import { observationViews, type ObservationView } from '@/lib/diagnosis';
import { confirmHaptic } from '@/lib/haptics';
import {
  CONFLICT_CODE,
  MESSAGE_SENDER,
  PRICE_STATUS,
  REQUEST_ACTOR_ROLE,
  REQUEST_STATUS,
  VISIT_STATUS,
  type RequestStatus,
} from '@/lib/enums';
import { declinedReturnLine, timelineItems, type TimelineRow } from '@/lib/jobEvents';
import {
  EXPIRED,
  hasExpired,
  isOpenVisit,
  jobRecord,
  jobStatusView,
  isMissedVisit,
  isRunningLate,
  bookedWindow,
  proposalLine,
  visitSlip,
  visitProposal,
  type JobRecord,
  type JobStatusView,
  type VisitProposal,
} from '@/lib/jobStatus';
import { openDialer } from '@/lib/phone';
import { DEFAULT_JOB_MINUTES } from '@/lib/sessionBooking';
import { authStore } from '@/stores/auth/AuthStore';
import { OWN_BOOKING_MESSAGE, SLOT_HELD_MESSAGE } from '@/stores/booking/BookingFormStore';
import { formatPrice, isFree } from '@/lib/price';
import {
  isWellFormedBrief,
  isWellFormedRequest,
  isWellFormedReturnOf,
  isWellFormedVisit,
} from '@/lib/requestShape';
import { jobTimelineStore } from '@/stores/jobs/JobTimelineStore';

export const SLOT_TAKEN_MESSAGE = 'This time was just taken. Pick another time, then accept again.';
export const REQUESTED_TIME_PASSED_MESSAGE =
  'The time you asked for has passed. Pick a new time, then accept.';
export const JOB_CHANGED_MESSAGE = "This job changed. Here's the latest.";
export const JOB_NOT_FOUND_MESSAGE = "This job couldn't be found.";
// Picking a new time happens on the provider's profile, away from the job.
export const TIME_NOT_CHANGED_MESSAGE =
  "This job changed, so its time wasn't changed. Go back to see it.";
export const TIME_REFUSED_MESSAGE = "That time can't be booked any more. Pick another one.";
export const TIME_TAKEN_MESSAGE =
  'That time is no longer free, or has passed. Keep the current time or propose another.';

// Answers to a proposed new time for the next visit, on either side.
export type TimeAnswer = 'acceptTime' | 'declineTime' | 'withdrawTime';

type JobAction = 'accept' | 'decline' | 'cancel' | 'retime' | TimeAnswer;

export function isTimeAnswer(action: string | null): action is TimeAnswer {
  return action === 'acceptTime' || action === 'declineTime' || action === 'withdrawTime';
}

// A refused answer to a new time, for both job stores; null leaves it to the
// store's own mapping. A 409 CONFLICT on accept is the time overlapping another
// booking, a time already passed, or no proposal left (fixify-server
// src/libraries/visit-rules.ts assertRescheduleAction, visits.ts
// acceptReschedule); any other 409, or a
// 403 (the proposal changed hands), means the screen was stale.
export function timeAnswerErrorMessage(answer: TimeAnswer, err: unknown): string | null {
  if (!(err instanceof ApiError)) return null;
  if (err.status === 409 && err.code === CONFLICT_CODE.CONFLICT && answer === 'acceptTime') {
    return TIME_TAKEN_MESSAGE;
  }
  // The customer has another booking at the proposed time; only the
  // customer is told which, so the provider reads the server's text.
  if (err.code === CONFLICT_CODE.CUSTOMER_TIME_CONFLICT) {
    return conflictingRequestId(err) !== null ? OWN_BOOKING_MESSAGE : toUserMessage(err);
  }
  return err.status === 409 || err.status === 403 ? JOB_CHANGED_MESSAGE : null;
}

// The customer may cancel from these (fixify-server
// src/libraries/request-state-machine.ts TRANSITION_ACTORS).
const CANCELLABLE: ReadonlySet<RequestStatus> = new Set<RequestStatus>([
  REQUEST_STATUS.PENDING,
  REQUEST_STATUS.SCHEDULED,
  REQUEST_STATUS.IN_PROGRESS,
]);

function loadErrorMessage(err: unknown): string {
  return err instanceof ApiError && err.status === 404 ? JOB_NOT_FOUND_MESSAGE : toUserMessage(err);
}

// A 409 CONFLICT on accept: the slot taken, the requested time passed, or
// another write first. The quote card then offers a new time.
// An accept refused on its time, taken by another booking or passed: either
// way the way out is a new time.
function needsNewTime(action: JobAction, err: unknown): boolean {
  return (
    action === 'accept' &&
    err instanceof ApiError &&
    err.status === 409 &&
    (err.code === CONFLICT_CODE.CONFLICT || err.code === CONFLICT_CODE.REQUESTED_START_PASSED)
  );
}

// None of the accept 409s can be fixed from this screen. Any other 409
// means the screen was stale. A passed time has its own code,
// REQUESTED_START_PASSED; a plain CONFLICT is a slot taken.
function actionErrorMessage(action: JobAction, err: unknown): string {
  if (isTimeAnswer(action)) return timeAnswerErrorMessage(action, err) ?? loadErrorMessage(err);
  // A slot is in the future and inside working hours when listed, so a 400 on
  // a new time means it went stale (src/libraries/requests.ts changeRequestedStart).
  if (action === 'retime' && err instanceof ApiError) {
    if (err.code === CONFLICT_CODE.SLOT_HELD) return SLOT_HELD_MESSAGE;
    if (err.code === CONFLICT_CODE.CUSTOMER_TIME_CONFLICT) return OWN_BOOKING_MESSAGE;
    if (err.status === 409) return TIME_NOT_CHANGED_MESSAGE;
    if (err.status === 400) return TIME_REFUSED_MESSAGE;
  }
  if (needsNewTime(action, err)) {
    return err instanceof ApiError && err.code === CONFLICT_CODE.REQUESTED_START_PASSED
      ? REQUESTED_TIME_PASSED_MESSAGE
      : SLOT_TAKEN_MESSAGE;
  }
  if (err instanceof ApiError && err.status === 409) {
    if (err.code === CONFLICT_CODE.CANCEL_WINDOW_CLOSED) return CANCEL_WINDOW_CLOSED_MESSAGE;
    if (err.code === CONFLICT_CODE.CONFLICT || err.code === CONFLICT_CODE.INVALID_TRANSITION) {
      return JOB_CHANGED_MESSAGE;
    }
  }
  return loadErrorMessage(err);
}

// One job as the customer sees it, and the customer's actions on it. Never
// optimistic: an action's response says only whether it worked, and the job
// shown is always the next GET /requests/:id. User-scoped, so it is cleared
// on sign-out.
export class JobStore {
  jobId: string | null = null;
  job: RequestDetails | null = null;
  // The problem as the customer described it, loaded with the job: their
  // photos and the AI's diagnosis, from the intake session the job was booked
  // from (empty for a job booked from a search).
  brief: IssueCard | null = null;
  isLoading = false;
  readonly pull = new PullState();
  error: string | null = null;
  // The action waiting on the server, and its refetch.
  actionInFlight: JobAction | null = null;
  actionError: string | null = null;
  // The action actionError belongs to, so it shows where that action is.
  failedAction: JobAction | null = null;
  // The last accept failed because its time was taken; the way out is a new
  // time, so the quote card offers one.
  slotTaken = false;
  callError: string | null = null;
  calendarError: string | null = null;
  // A quote the server just took, for the success sheet: a first quote books
  // the job, a revised one agrees a new price. Never set before the server
  // answers.
  accepted: 'booked' | 'newPrice' | null = null;
  readonly cancelChoice = new CancelChoice(
    REQUEST_ACTOR_ROLE.CUSTOMER,
    () => this.job?.cancelWindow ?? null,
  );
  // The customer's own voice notes, one playing at a time.
  readonly playback = new AudioPlayback();
  // Only the newest load may write its result.
  private loadSeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq'>(this, { loadSeq: false, photoSource: false });
  }

  // A photo's image source, built on each render so the token is never kept
  // here.
  photoSource(url: string): { uri: string; headers: Record<string, string> } {
    return intakePhotoSource(url);
  }

  // What the customer wrote, photographed and said, without the AI's replies.
  get customerMessages(): IntakeMessage[] {
    return (this.brief?.messages ?? []).filter(({ sender }) => sender === MESSAGE_SENDER.CUSTOMER);
  }

  // Every photo the customer sent while describing the problem, in order.
  get photos(): IntakePhoto[] {
    return this.customerMessages.flatMap(({ photos }) => photos);
  }

  // A customer message's voice note, or null when it has none.
  voiceNoteFor(message: IntakeMessage): VoiceNoteView | null {
    return this.playback.noteForMessage(message, intakeAudioSource);
  }

  // Leaving the job stops a voice note; coming back tries an unavailable one again.
  blur(): void {
    this.playback.reset();
  }

  get diagnosis(): IntakeDiagnosis | null {
    return this.brief?.diagnosis ?? null;
  }

  // What the AI noticed, each with where in the customer's photos it was
  // seen, when it was.
  get observations(): ObservationView[] {
    return this.diagnosis === null ? [] : observationViews(this.diagnosis, this.photos);
  }

  // The diagnosis finished after the customer booked, so they never saw it
  // (fixify-server docs/ai-plan.md §7).
  get isLateDiagnosis(): boolean {
    return this.diagnosis !== null && this.brief?.isLate === true;
  }

  // A new price the provider proposed mid-job, waiting on the customer.
  get isRevisedQuote(): boolean {
    const { job } = this;
    return (
      job !== null &&
      job.status === REQUEST_STATUS.IN_PROGRESS &&
      job.priceStatus === PRICE_STATUS.PROPOSED &&
      job.revisedPrice !== null
    );
  }

  // A quote the customer can accept or decline (fixify-server
  // src/libraries/quote-rules.ts QUOTE_RULES).
  get canRespondToQuote(): boolean {
    const { job } = this;
    if (job === null || job.priceStatus !== PRICE_STATUS.PROPOSED) return false;
    return job.status === REQUEST_STATUS.PENDING || this.isRevisedQuote;
  }

  // The price to show: the one waiting on the customer, or the agreed one.
  // Null with no quote yet, or after the customer declined one. A string, for
  // display only.
  get quotedPrice(): string | null {
    const { job } = this;
    if (job === null) return null;
    if (this.isRevisedQuote) return job.revisedPrice;
    return job.priceStatus === PRICE_STATUS.PROPOSED || job.priceStatus === PRICE_STATUS.ACCEPTED
      ? job.price
      : null;
  }

  get parts(): RequestItem[] {
    return this.job?.items ?? [];
  }

  // The time the customer asked for, until a visit is booked; after that the
  // visits are the times, and the two may differ.
  get askedFor(): string | null {
    const { job } = this;
    return job === null || job.visits.length > 0 ? null : job.requestedStart;
  }

  // The visit shown big: the first one still open, in the server's order (by
  // booked start). None once the job is closed, whatever its visits say.
  get nextVisit(): RequestVisit | null {
    const { job } = this;
    if (job?.status !== REQUEST_STATUS.SCHEDULED && job?.status !== REQUEST_STATUS.IN_PROGRESS) {
      return null;
    }
    return job.visits.find(({ status }) => isOpenVisit(status)) ?? null;
  }

  // A booked visit not yet started. One running is already under way.
  get canAddToCalendar(): boolean {
    return this.nextVisit?.status === VISIT_STATUS.SCHEDULED;
  }

  // An open new time for the next visit, if it is still to start: only a
  // scheduled visit can move (fixify-server src/libraries/visit-rules.ts
  // assertRescheduleAction).
  get proposal(): VisitProposal | null {
    const visit = this.nextVisit;
    return visit?.status === VISIT_STATUS.SCHEDULED
      ? visitProposal(visit, REQUEST_ACTOR_ROLE.CUSTOMER)
      : null;
  }

  // One open proposal per visit, so none while one waits.
  get canProposeTime(): boolean {
    return this.nextVisit?.status === VISIT_STATUS.SCHEDULED && this.proposal === null;
  }

  get proposalWaitsOnYou(): boolean {
    return this.proposal !== null && !this.proposal.isMine;
  }

  // The open new time has passed by the phone's clock, so it can only be
  // declined or withdrawn. A method, so it reads the clock when the screen renders.
  proposalExpired(now: Date = new Date()): boolean {
    const { proposal } = this;
    return proposal !== null && hasPassed(proposal.start, now);
  }

  // The next visit is booked, not started, and past its start by the phone's
  // clock. A method, as proposalExpired.
  isRunningLate(now: Date = new Date()): boolean {
    return isRunningLate(this.nextVisit, now);
  }

  // The next visit's booked window ended with no start. A method, as
  // proposalExpired.
  isMissed(now: Date = new Date()): boolean {
    return isMissedVisit(this.nextVisit, now);
  }

  // "Running late" or "Missed visit" beside the next visit, else null.
  slip(now: Date = new Date()): string | null {
    return visitSlip(this.nextVisit, now);
  }

  // A new time can be proposed: none inside the cancel window.
  canProposeTimeNow(now: Date = new Date()): boolean {
    return this.canProposeTime && this.cancelChoice.state(now) !== 'closed';
  }

  // The cancel confirm's words for where the job stands. A method: it reads
  // the clock when Cancel is tapped.
  cancelPrompt(now: Date = new Date()): CancelPrompt | null {
    const { job } = this;
    if (job === null) return null;
    const at = this.nextVisit?.scheduledStart ?? job.requestedStart;
    const canProposeTime = this.canProposeTimeNow(now);
    return cancelPrompt({ status: job.status, name: job.otherPartyName, at, canProposeTime }, now);
  }

  // The next visit's length, which a new time keeps.
  get visitLength(): number | null {
    const visit = this.nextVisit;
    return visit?.status === VISIT_STATUS.SCHEDULED
      ? minutesBetween(visit.scheduledStart, visit.scheduledEnd)
      : null;
  }

  // Solid brand blue while the next step is the customer's to take.
  get nextStepTone(): 'default' | 'action' {
    return this.proposalWaitsOnYou ? 'action' : 'default';
  }

  // Any action waiting on the server; every action control is disabled.
  get isBusy(): boolean {
    return this.actionInFlight !== null;
  }

  get isCancelling(): boolean {
    return this.actionInFlight === 'cancel';
  }

  get isRetiming(): boolean {
    return this.actionInFlight === 'retime';
  }

  // The answer to a new time waiting on the server, for its buttons.
  get timeAnswerBusy(): TimeAnswer | null {
    return isTimeAnswer(this.actionInFlight) ? this.actionInFlight : null;
  }

  // A refused answer to a new time, shown with the proposal.
  get timeError(): string | null {
    return isTimeAnswer(this.failedAction) ? this.actionError : null;
  }

  get canCancel(): boolean {
    return this.job !== null && CANCELLABLE.has(this.job.status);
  }

  get isPaid(): boolean {
    return this.job?.paidAt != null;
  }

  // Agreed at 0: a return visit done for nothing, with nothing to pay.
  get isFreeJob(): boolean {
    const price = this.job?.price ?? null;
    return price !== null && isFree(price);
  }

  // The job done and paid, summed up in place of the next step.
  get record(): JobRecord | null {
    return this.job === null ? null : jobRecord(this.job, this.quotedPrice);
  }

  // This job's history, worded for the customer.
  get timeline(): TimelineRow[] {
    const { job } = this;
    if (job === null || jobTimelineStore.jobId !== job.id) return [];
    return timelineItems(jobTimelineStore.entries, REQUEST_ACTOR_ROLE.CUSTOMER, job.otherPartyName);
  }

  // Cancelled by the server's expiry; reads Cancelled until the timeline loads.
  get isExpired(): boolean {
    const { job } = this;
    return (
      job !== null &&
      jobTimelineStore.jobId === job.id &&
      hasExpired(job.status, jobTimelineStore.entries)
    );
  }

  // The status band's words and colour.
  get statusView(): JobStatusView | null {
    const { job } = this;
    if (job === null) return null;
    return this.isExpired
      ? EXPIRED
      : jobStatusView(job.status, job.priceStatus, REQUEST_ACTOR_ROLE.CUSTOMER, job.rejectReason);
  }

  // A cancelled or expired job booked from an intake: its session is frozen,
  // so booking again starts by describing the problem again.
  get canDescribeAgain(): boolean {
    return this.job?.status === REQUEST_STATUS.CANCELLED && this.job.intakeSessionId !== null;
  }

  // A return visit's link to the job it is for (a separate request, not a
  // follow-up visit).
  get returnVisitRow(): { requestId: string; title: string; supporting: string } | null {
    const returnOf = this.job?.returnOf ?? null;
    if (this.job === null || returnOf === null) return null;
    return {
      requestId: returnOf.requestId,
      title: `Return visit for your ${this.job.categoryName} job of ${formatDay(returnOf.completedAt)}`,
      supporting: `Original price ${formatPrice(returnOf.price)}`,
    };
  }

  // One review per completed job (fixify-server src/models-db/reviews.ts insertReview).
  get canReview(): boolean {
    return this.job?.status === REQUEST_STATUS.COMPLETED && !this.job.hasReview;
  }

  // What happens next, in one line, from the job the server last returned, so
  // it changes only once the server confirms. Null where the quote card or
  // the status band already says it. A method, as proposalExpired.
  headline(now: Date = new Date()): string | null {
    const { job } = this;
    if (job === null || this.canRespondToQuote) return null;
    const name = job.otherPartyName;
    if (this.proposal !== null) {
      return proposalLine(this.proposal, name, this.proposalExpired(now));
    }
    // Not started may not mean not there, so neither line blames the provider.
    const visit = this.nextVisit;
    if (visit !== null && this.isMissed(now)) {
      return `The visit on ${bookedWindow(visit)} wasn't started. If ${name} came, ask them to mark it in the app. If not, propose a new time or cancel.`;
    }
    if (this.isRunningLate(now)) {
      return `${name} hasn't started yet. Call them, propose a new time, or cancel.`;
    }
    switch (job.status) {
      case REQUEST_STATUS.PENDING:
        if (job.priceStatus === PRICE_STATUS.DECLINED) {
          return `You declined the quote. ${name} may send a new price, or you can cancel this request.`;
        }
        return job.priceStatus === PRICE_STATUS.NONE
          ? `Sent to ${name}. They'll reply with a price.`
          : null;
      case REQUEST_STATUS.SCHEDULED: {
        const visit = job.visits.find((v) => v.status === VISIT_STATUS.SCHEDULED);
        if (visit === undefined) return null;
        return `Booked for ${formatDay(visit.scheduledStart)}, ${formatTime(visit.scheduledStart)}.`;
      }
      case REQUEST_STATUS.IN_PROGRESS: {
        const next = job.visits.find((v) => v.status === VISIT_STATUS.SCHEDULED);
        if (next === undefined || job.visits.some((v) => v.status === VISIT_STATUS.IN_PROGRESS)) {
          return `${name} is on the job.`;
        }
        return `Next visit: ${formatDay(next.scheduledStart)}, ${formatTime(next.scheduledStart)}.`;
      }
      case REQUEST_STATUS.COMPLETED:
        return job.hasReview
          ? `Thanks. Your review is on ${name}'s profile, tied to this job.`
          : `Job done. How did ${name} do?`;
      // A declined return visit says why; otherwise the status band says it all.
      case REQUEST_STATUS.REJECTED:
        return job.returnOfRequestId === null
          ? null
          : declinedReturnLine(
              name,
              jobTimelineStore.jobId === job.id ? jobTimelineStore.entries : [],
            );
      case REQUEST_STATUS.CANCELLED:
        return null;
    }
  }

  // How long the visit at a new time would be: the server checks this length
  // against the provider's hours (src/libraries/requests.ts changeRequestedStart).
  get visitMinutes(): number | null {
    return this.job === null ? null : (this.job.estimatedDurationMinutes ?? DEFAULT_JOB_MINUTES);
  }

  // The quote answer waiting on the server, for the quote card's buttons.
  get quoteBusy(): 'accept' | 'decline' | null {
    const action = this.actionInFlight;
    return action === 'accept' || action === 'decline' ? action : null;
  }

  // A pending request whose requested time has passed by the phone's clock.
  // Methods, not getters: they read the clock when the screen renders.
  requestedTimePassed(now: Date = new Date()): boolean {
    const { job } = this;
    return (
      job?.status === REQUEST_STATUS.PENDING &&
      job.requestedStart !== null &&
      hasPassed(job.requestedStart, now)
    );
  }

  // Why the quote card offers a new time instead of Accept: the last accept
  // failed on its time, or a first quote waits on a time already passed.
  retimeMessage(now: Date = new Date()): string | null {
    if (this.slotTaken) return this.actionError;
    return this.canRespondToQuote && !this.isRevisedQuote && this.requestedTimePassed(now)
      ? REQUESTED_TIME_PASSED_MESSAGE
      : null;
  }

  // With no quote to answer, a passed time is still the customer's to fix:
  // the provider would be quoting for a time that is gone.
  pendingTimeNotice(now: Date = new Date()): string | null {
    const { job } = this;
    if (job === null || job.priceStatus === PRICE_STATUS.PROPOSED) return null;
    return this.requestedTimePassed(now)
      ? `The time you asked for has passed. Pick a new time so ${job.otherPartyName} can quote for it.`
      : null;
  }

  // Any other failed action, shown on the screen it happened on.
  get otherActionError(): string | null {
    return this.slotTaken || isTimeAnswer(this.failedAction) ? null : this.actionError;
  }

  // Whether the store holds this job. Until open() runs it may hold another.
  isOpen(id: string | null): boolean {
    return id !== null && this.jobId === id;
  }

  // The job for this id, or null while the store holds another.
  jobFor(id: string | null): RequestDetails | null {
    return this.isOpen(id) ? this.job : null;
  }

  viewState(id: string | null): DetailState {
    return detailState({
      hasId: id !== null,
      isCurrent: this.isOpen(id),
      hasItem: this.job !== null,
      error: this.error,
    });
  }

  // Runs on every focus. Another job starts from nothing.
  open(id: string): Promise<void> {
    if (id !== this.jobId) {
      this.clear();
      this.jobId = id;
    }
    this.actionError = null;
    this.failedAction = null;
    this.slotTaken = false;
    return this.refresh();
  }

  async refresh(): Promise<void> {
    const id = this.jobId;
    if (id === null) return;
    const seq = ++this.loadSeq;
    this.isLoading = true;
    this.error = null;
    this.calendarError = null;
    try {
      // Together, so the screen never shows the job without its brief.
      const [{ request }, { issueCard }] = await Promise.all([getRequest(id), getIssueCard(id)]);
      if (seq !== this.loadSeq) return;
      if (
        !isWellFormedRequest(request) ||
        !request.visits.every(isWellFormedVisit) ||
        !isWellFormedReturnOf(request.returnOf) ||
        !isWellFormedBrief(issueCard)
      ) {
        throw new Error(
          'GET /requests/:id or its issue card returned an unknown value or a malformed price or time',
        );
      }
      runInAction(() => {
        this.job = request;
        this.brief = issueCard;
      });
    } catch (err) {
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        this.error = loadErrorMessage(err);
      });
    } finally {
      if (seq === this.loadSeq) {
        runInAction(() => {
          this.isLoading = false;
        });
      }
    }
  }

  async acceptQuote(): Promise<void> {
    const kind = this.isRevisedQuote ? 'newPrice' : 'booked';
    if (await this.act('accept', acceptQuote)) {
      confirmHaptic();
      runInAction(() => {
        this.accepted = kind;
      });
    }
  }

  dismissAccepted(): void {
    this.accepted = null;
  }

  async declineQuote(): Promise<void> {
    await this.act('decline', declineQuote);
  }

  // Sent with the picked reason and note; nothing is sent until they are
  // valid (the form shows why). True when the server took it.
  async cancel(): Promise<boolean> {
    const body = this.cancelChoice.form.body();
    if (body === null) return false;
    const { submit } = this.cancelChoice;
    submit.begin();
    const sent = await this.act('cancel', (id) => cancelRequest(id, body));
    if (sent) submit.succeeded();
    else submit.failed();
    return sent;
  }

  // A refused cancel, shown on the Cancel screen.
  get cancelError(): string | null {
    return this.failedAction === 'cancel' ? this.actionError : null;
  }

  // A new time for a pending job, a slot's start sent unchanged. True when the
  // server took it.
  changeRequestedStart(start: string): Promise<boolean> {
    return this.act('retime', (id) => changeRequestedStart(id, { requestedStart: start }));
  }

  // The answers to the provider's new time for the next visit, and the
  // customer's own withdrawn. Each is for the visit on screen when tapped.
  async acceptTime(): Promise<void> {
    await this.answerTime('acceptTime', false, acceptVisitTime);
  }

  async declineTime(): Promise<void> {
    await this.answerTime('declineTime', false, declineVisitTime);
  }

  async withdrawTime(): Promise<void> {
    await this.answerTime('withdrawTime', true, withdrawVisitTime);
  }

  private async answerTime(
    answer: TimeAnswer,
    asProposer: boolean,
    send: (id: string, visitId: string) => Promise<unknown>,
  ): Promise<void> {
    const visit = this.nextVisit;
    if (visit === null || this.proposal?.isMine !== asProposer) return;
    await this.act(answer, (id) => send(id, visit.id));
  }

  async call(): Promise<void> {
    if (this.job === null) return;
    const phone = this.job.otherPartyPhone;
    this.callError = null;
    try {
      await openDialer(phone);
    } catch {
      runInAction(() => {
        this.callError = `Couldn't open your phone app. The number is ${phone}.`;
      });
    }
  }

  async addToCalendar(): Promise<void> {
    const { job, nextVisit: visit } = this;
    if (job === null || visit === null || !this.canAddToCalendar) return;
    this.calendarError = null;
    try {
      await addVisitToCalendar({
        title: `Fixify: ${job.categoryName}, ${job.otherPartyName}`,
        start: visit.scheduledStart,
        end: visit.scheduledEnd,
        location: job.addressText,
        notes: job.description,
      });
    } catch {
      runInAction(() => {
        this.calendarError = CALENDAR_ERROR_MESSAGE;
      });
    }
  }

  reset(): void {
    this.loadSeq++;
    this.jobId = null;
    this.clear();
  }

  private clear(): void {
    this.job = null;
    this.brief = null;
    this.isLoading = false;
    this.error = null;
    this.actionInFlight = null;
    this.actionError = null;
    this.failedAction = null;
    this.slotTaken = false;
    this.callError = null;
    this.calendarError = null;
    this.accepted = null;
    this.cancelChoice.reset();
    this.playback.reset();
  }

  // Sent once, never retried. Success or failure, the job is fetched again,
  // and the action stays in flight until that refetch settles. True when the
  // server took the action.
  private async act(action: JobAction, send: (id: string) => Promise<unknown>): Promise<boolean> {
    const id = this.jobId;
    if (id === null || this.actionInFlight !== null) return false;
    this.actionInFlight = action;
    this.actionError = null;
    this.failedAction = null;
    this.slotTaken = false;
    let sent = true;
    try {
      await send(id);
    } catch (err) {
      sent = false;
      if (id !== this.jobId) return false;
      runInAction(() => {
        this.actionError = actionErrorMessage(action, err);
        this.failedAction = action;
        this.slotTaken = needsNewTime(action, err);
      });
    }
    // Signed out or moved to another job while waiting.
    if (id !== this.jobId) return false;
    await this.refresh();
    if (id !== this.jobId) return false;
    jobTimelineStore.reloadFor(id);
    runInAction(() => {
      this.actionInFlight = null;
    });
    return sent;
  }
}

export const jobStore = new JobStore();
authStore.onSignOut(() => jobStore.reset());
