import { makeAutoObservable, runInAction } from 'mobx';

import {
  intakeAudioSource,
  intakePhotoSource,
  type IntakeDiagnosis,
  type IntakeMessage,
} from '@/api/intake';
import {
  acceptVisitTime,
  cancelRequest,
  completeRequest,
  declineVisitTime,
  getIssueCard,
  getRequest,
  markRequestPaid,
  rejectRequest,
  startRequest,
  withdrawVisitTime,
  type IssueCard,
  type RequestDetails,
  type RequestItem,
  type RequestVisit,
} from '@/api/requests';
import type { VoiceNoteView } from '@/components/ui/VoiceNote';
import { AudioPlayback } from '@/helpers/AudioPlayback';
import { CancelChoice } from '@/helpers/CancelChoice';
import { LeavingSubmit } from '@/helpers/LeavingSubmit';
import { PullState } from '@/helpers/PullState';
import { ReasonForm } from '@/helpers/ReasonForm';
import { ApiError, toUserMessage } from '@/lib/apiClient';
import { addVisitToCalendar, CALENDAR_ERROR_MESSAGE } from '@/lib/calendar';
import { cancelPrompt, type CancelPrompt } from '@/lib/cancelText';
import { CANCEL_WINDOW_CLOSED_MESSAGE } from '@/lib/cancelWindow';
import {
  formatDate,
  formatDay,
  formatTime,
  hasPassed,
  isOnDate,
  minutesBetween,
} from '@/lib/dateTime';
import { detailState, type DetailState } from '@/lib/detailState';
import { observationViews, type ObservationView } from '@/lib/diagnosis';
import { directionsUrl, type GeoPoint } from '@/lib/geo';
import { confirmHaptic } from '@/lib/haptics';
import { openUrl } from '@/lib/links';
import { openDialer } from '@/lib/phone';
import {
  CONFLICT_CODE,
  MESSAGE_SENDER,
  PRICE_STATUS,
  REJECT_REASON,
  REQUEST_ACTOR_ROLE,
  REQUEST_STATUS,
  VISIT_STATUS,
  type RejectReason,
  type RequestStatus,
} from '@/lib/enums';
import { timelineItems, type TimelineRow } from '@/lib/jobEvents';
import {
  EXPIRED,
  hasExpired,
  isOpenVisit,
  isYourTurn,
  jobRecord,
  jobStatusView,
  isLongRunning,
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
import { formatPrice, isFree } from '@/lib/price';
import { authStore } from '@/stores/auth/AuthStore';
import {
  isTimeAnswer,
  JOB_CHANGED_MESSAGE,
  timeAnswerErrorMessage,
  type TimeAnswer,
} from '@/stores/jobs/JobStore';
import {
  isWellFormedBrief,
  isWellFormedRequest,
  isWellFormedReturnOf,
  isWellFormedVisit,
} from '@/lib/requestShape';
import { jobTimelineStore } from '@/stores/jobs/JobTimelineStore';

export const REQUEST_NOT_FOUND_MESSAGE = "This request couldn't be found.";
export const DIRECTIONS_ERROR_MESSAGE = "Couldn't open maps.";

type ProviderJobAction = 'reject' | 'cancel' | 'start' | 'complete' | 'markPaid' | TimeAnswer;

// The provider may cancel only once the job is booked; a pending one is
// declined instead (fixify-server src/libraries/request-state-machine.ts TRANSITION_ACTORS).
const PROVIDER_CANCELLABLE: ReadonlySet<RequestStatus> = new Set<RequestStatus>([
  REQUEST_STATUS.SCHEDULED,
  REQUEST_STATUS.IN_PROGRESS,
]);

// The parts list can change until the job closes (fixify-server
// src/libraries/request-items.ts PARTS_EDITABLE).
const PARTS_EDITABLE: ReadonlySet<RequestStatus> = new Set<RequestStatus>([
  REQUEST_STATUS.PENDING,
  REQUEST_STATUS.SCHEDULED,
  REQUEST_STATUS.IN_PROGRESS,
]);

// One visit running and no other open: what completing and adding a follow-up
// both need (fixify-server src/libraries/visit-rules.ts assertCanAddFollowUp).
function isOnlyOpenVisitRunning({ visits }: RequestDetails): boolean {
  const open = visits.filter(
    ({ status }) => status !== VISIT_STATUS.DONE && status !== VISIT_STATUS.CANCELLED,
  );
  return open.length === 1 && open[0].status === VISIT_STATUS.IN_PROGRESS;
}

function loadErrorMessage(err: unknown): string {
  // 403: the request isn't assigned to this provider; 404: it doesn't exist.
  return err instanceof ApiError && (err.status === 404 || err.status === 403)
    ? REQUEST_NOT_FOUND_MESSAGE
    : toUserMessage(err);
}

// The server refuses a start this long before the visit (src/libraries/requests.ts
// startRequest).
const EARLY_START_LIMIT_MINUTES = 24 * 60;

// A 409 means the screen was stale: the customer cancelled, or the request
// moved on, since it loaded. A start more than a day early is refused with
// the same CONFLICT as a stale one, so the phone's clock tells them apart;
// then the server's text, which names the visit's day, is shown.
function actionErrorMessage(
  action: ProviderJobAction,
  err: unknown,
  visitStart: string | null,
  now: Date,
): string {
  if (isTimeAnswer(action)) return timeAnswerErrorMessage(action, err) ?? loadErrorMessage(err);
  if (
    action === 'start' &&
    err instanceof ApiError &&
    err.code === CONFLICT_CODE.CONFLICT &&
    visitStart !== null &&
    !hasPassed(visitStart, now, -EARLY_START_LIMIT_MINUTES)
  ) {
    return toUserMessage(err);
  }
  if (err instanceof ApiError && err.code === CONFLICT_CODE.CANCEL_WINDOW_CLOSED) {
    return CANCEL_WINDOW_CLOSED_MESSAGE;
  }
  if (
    err instanceof ApiError &&
    err.status === 409 &&
    (err.code === CONFLICT_CODE.CONFLICT || err.code === CONFLICT_CODE.INVALID_TRANSITION)
  ) {
    return JOB_CHANGED_MESSAGE;
  }
  return loadErrorMessage(err);
}

// One job as its provider sees it: the job itself (GET /requests/:id: status,
// the customer's name, visits) and the customer's problem (GET
// /requests/:id/issue-card: description, diagnosis, photos), loaded together
// so the screen never shows one without the other. Never optimistic: an
// action's response says only whether it worked, then both are fetched again.
// User-scoped, so it is cleared on sign-out.
export class ProviderJobStore {
  jobId: string | null = null;
  job: RequestDetails | null = null;
  brief: IssueCard | null = null;
  isLoading = false;
  readonly pull = new PullState();
  error: string | null = null;
  // The action waiting on the server, and its refetch.
  actionInFlight: ProviderJobAction | null = null;
  actionError: string | null = null;
  // The action actionError belongs to, so it shows where that action is.
  failedAction: ProviderJobAction | null = null;
  // The server just took Mark as complete, for the success sheet. Never set
  // before it answers.
  completed = false;
  calendarError: string | null = null;
  directionsError: string | null = null;
  callError: string | null = null;
  readonly cancelChoice = new CancelChoice(
    REQUEST_ACTOR_ROLE.PROVIDER,
    () => this.job?.cancelWindow ?? null,
  );
  // Why a return visit is declined, on the Decline screen; it leaves on
  // success, so it stays disabled then (helpers/LeavingSubmit).
  readonly declineForm = new ReasonForm<RejectReason>(REJECT_REASON.OTHER);
  readonly declineSubmit = new LeavingSubmit();
  // The customer's voice notes, one playing at a time.
  readonly playback = new AudioPlayback();
  // Only the newest load may write its result.
  private loadSeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq'>(this, { loadSeq: false, photoSource: false });
  }

  // A customer photo's image source, built on each render so the token is
  // never kept here.
  photoSource(url: string): { uri: string; headers: Record<string, string> } {
    return intakePhotoSource(url);
  }

  // A customer message's voice note, or null when it has none.
  voiceNoteFor(message: IntakeMessage): VoiceNoteView | null {
    const { audio } = message;
    if (!audio) return null;
    return this.playback.noteFor(String(message.id), audio.seconds, () =>
      intakeAudioSource(audio.url),
    );
  }

  // Leaving the job stops a voice note; coming back tries an unavailable one again.
  blur(): void {
    this.playback.reset();
  }

  // This job's history, worded for the provider.
  get timeline(): TimelineRow[] {
    const { job } = this;
    if (job === null || jobTimelineStore.jobId !== job.id) return [];
    return timelineItems(jobTimelineStore.entries, REQUEST_ACTOR_ROLE.PROVIDER, job.otherPartyName);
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
      : jobStatusView(job.status, job.priceStatus, REQUEST_ACTOR_ROLE.PROVIDER, job.rejectReason);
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
      ? visitProposal(visit, REQUEST_ACTOR_ROLE.PROVIDER)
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

  // The next visit's booked window ended with no start. Start stays (the server
  // allows a late one), the screen asks whether it happened. A method, as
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

  // Cancelling a job under way first asks whether any work was done: if so,
  // completing it is the better way out (other platforms charge most for a
  // cancel after the start).
  get asksWorkDone(): boolean {
    return this.job?.status === REQUEST_STATUS.IN_PROGRESS;
  }

  // Why the job under way can't be marked complete yet, else null.
  get completeBlocker(): string | null {
    const { job } = this;
    if (job?.status !== REQUEST_STATUS.IN_PROGRESS || this.canComplete) return null;
    if (this.revisionSent !== null) {
      const offer = isFree(this.revisionSent)
        ? 'your offer to do it for free'
        : `the new price of ${formatPrice(this.revisionSent)}`;
      return `Mark it complete once ${job.otherPartyName} answers ${offer}.`;
    }
    if (this.canStart) return 'Start the next visit first, then mark the job complete.';
    return "It can't be marked complete right now.";
  }

  // The visit under way started over a day ago and the job is still open. A
  // method, as proposalExpired.
  isLongRunning(now: Date = new Date()): boolean {
    return isLongRunning(this.nextVisit, now);
  }

  // The next visit's length, which a new time keeps.
  get visitLength(): number | null {
    const visit = this.nextVisit;
    return visit?.status === VISIT_STATUS.SCHEDULED
      ? minutesBetween(visit.scheduledStart, visit.scheduledEnd)
      : null;
  }

  // Solid brand blue while the next step is the provider's to take.
  // A method, as proposalExpired: a long-running visit makes it the provider's move.
  nextStepTone(now: Date = new Date()): 'default' | 'action' {
    return this.isYourTurn ||
      this.proposalWaitsOnYou ||
      this.isLongRunning(now) ||
      this.isMissed(now)
      ? 'action'
      : 'default';
  }

  // Any action waiting on the server; every action control is disabled.
  get isBusy(): boolean {
    return this.actionInFlight !== null;
  }

  get isRejecting(): boolean {
    return this.actionInFlight === 'reject';
  }

  get isCancelling(): boolean {
    return this.actionInFlight === 'cancel';
  }

  get isStarting(): boolean {
    return this.actionInFlight === 'start';
  }

  get isCompleting(): boolean {
    return this.actionInFlight === 'complete';
  }

  get isMarkingPaid(): boolean {
    return this.actionInFlight === 'markPaid';
  }

  // The answer to a new time waiting on the server, for its buttons.
  get timeAnswerBusy(): TimeAnswer | null {
    return isTimeAnswer(this.actionInFlight) ? this.actionInFlight : null;
  }

  // A refused answer to a new time, shown with the proposal.
  get timeError(): string | null {
    return isTimeAnswer(this.failedAction) ? this.actionError : null;
  }

  // Any other failed action, shown in the footer above its button.
  get otherActionError(): string | null {
    return isTimeAnswer(this.failedAction) ? null : this.actionError;
  }

  // Where the customer pinned the job, when they did: both coordinates or
  // none, and none on every request from before the pin existed. Directions show
  // whenever there is one, whatever the job's status.
  get pin(): GeoPoint | null {
    const { job } = this;
    if (job === null || job.latitude === null || job.longitude === null) return null;
    return { latitude: job.latitude, longitude: job.longitude };
  }

  // The provider may decline only a request still waiting on them
  // (fixify-server src/libraries/request-state-machine.ts TRANSITION_ACTORS).
  get canReject(): boolean {
    return this.job?.status === REQUEST_STATUS.PENDING;
  }

  // A new request for the customer's earlier job, asked for free or below its
  // price because the work wasn't right (not a follow-up visit). Declining one
  // needs a reason.
  get isReturnVisit(): boolean {
    return (this.job?.returnOf ?? null) !== null;
  }

  // A return visit's link to the job it is for.
  get returnVisitRow(): { requestId: string; title: string; supporting: string } | null {
    const returnOf = this.job?.returnOf ?? null;
    if (this.job === null || returnOf === null) return null;
    return {
      requestId: returnOf.requestId,
      title: `Return visit for ${this.job.otherPartyName}'s ${this.job.categoryName} job of ${formatDay(returnOf.completedAt)}`,
      supporting: `Original price ${formatPrice(returnOf.price)}`,
    };
  }

  get canCancel(): boolean {
    return this.job !== null && PROVIDER_CANCELLABLE.has(this.job.status);
  }

  // A first quote, or a new one after the customer declined
  // (fixify-server src/libraries/quote-rules.ts QUOTE_RULES), while the
  // requested time is ahead: a passed one is refused (REQUESTED_START_PASSED).
  // A method, as pastTimeNotice, so it reads the clock when the screen renders.
  canQuote(now: Date = new Date()): boolean {
    const { job } = this;
    return (
      job?.status === REQUEST_STATUS.PENDING &&
      (job.priceStatus === PRICE_STATUS.NONE || job.priceStatus === PRICE_STATUS.DECLINED) &&
      (job.requestedStart === null || !hasPassed(job.requestedStart, now))
    );
  }

  // A booked job, its first visit due, or a job under way between visits with
  // a follow-up booked (fixify-server src/libraries/requests.ts startNextVisit).
  get canStart(): boolean {
    const { job } = this;
    if (job?.status === REQUEST_STATUS.SCHEDULED) return true;
    return (
      job?.status === REQUEST_STATUS.IN_PROGRESS &&
      job.visits.some(({ status }) => status === VISIT_STATUS.SCHEDULED) &&
      !job.visits.some(({ status }) => status === VISIT_STATUS.IN_PROGRESS)
    );
  }

  get startLabel(): string {
    return this.job?.status === REQUEST_STATUS.IN_PROGRESS ? 'Start next visit' : 'Start job';
  }

  // The visit's start when Start is tapped on another day than it is booked
  // for, so the screen can ask first; null when it is today or there is none.
  // A method, not a getter: it reads the phone's date at the moment of the tap.
  offDayStart(now: Date = new Date()): string | null {
    const visit = this.job?.visits.find(({ status }) => status === VISIT_STATUS.SCHEDULED);
    if (visit === undefined || isOnDate(visit.scheduledStart, now)) return null;
    return visit.scheduledStart;
  }

  // A pending request whose requested time has passed by the phone's clock:
  // the customer picks a new one before the job can be booked. A method, as
  // offDayStart, so it reads the clock when the screen renders.
  pastTimeNotice(now: Date = new Date()): string | null {
    const { job } = this;
    if (
      job?.status !== REQUEST_STATUS.PENDING ||
      job.requestedStart === null ||
      !hasPassed(job.requestedStart, now)
    ) {
      return null;
    }
    const name = job.otherPartyName;
    return job.priceStatus === PRICE_STATUS.PROPOSED
      ? `The time ${name} asked for has passed. They'll pick a new one when they accept your quote.`
      : `The time ${name} asked for has passed. They need to pick a new time before you can quote.`;
  }

  // A visit under way and no follow-up booked, unless a revised quote still
  // waits on the customer (fixify-server src/libraries/requests.ts completeRequest).
  get canComplete(): boolean {
    const { job } = this;
    return (
      job?.status === REQUEST_STATUS.IN_PROGRESS &&
      job.priceStatus !== PRICE_STATUS.PROPOSED &&
      isOnlyOpenVisitRunning(job)
    );
  }

  // Coming back another time (fixify-server src/libraries/visit-rules.ts
  // assertCanAddFollowUp).
  get canAddFollowUp(): boolean {
    const { job } = this;
    return job?.status === REQUEST_STATUS.IN_PROGRESS && isOnlyOpenVisitRunning(job);
  }

  // The cash was handed over: a completed job, once, and never a free one
  // (fixify-server src/libraries/requests.ts markRequestPaid).
  get canMarkPaid(): boolean {
    const { job } = this;
    return job?.status === REQUEST_STATUS.COMPLETED && job.paidAt === null && !this.isFreeJob;
  }

  // Agreed at 0: a return visit done for nothing, with no cash to collect.
  get isFreeJob(): boolean {
    const price = this.job?.price ?? null;
    return price !== null && isFree(price);
  }

  // The job screen's footer shows: a next step to take, or the error of the
  // action that failed. The screen pads the bottom inset only without it.
  // A method, as canQuote.
  hasFooterAction(now: Date = new Date()): boolean {
    return (
      this.canQuote(now) ||
      this.canStart ||
      this.canComplete ||
      this.canMarkPaid ||
      this.actionError !== null
    );
  }

  // Job photos, from booking until after the job is done (fixify-server
  // src/libraries/request-photos.ts PHOTOS_ALLOWED).
  get canAddPhotos(): boolean {
    const status = this.job?.status;
    return (
      status === REQUEST_STATUS.SCHEDULED ||
      status === REQUEST_STATUS.IN_PROGRESS ||
      status === REQUEST_STATUS.COMPLETED
    );
  }

  // A new price for extra work found mid-job, with a reason: only while in
  // progress on an agreed price (fixify-server src/libraries/quote-rules.ts
  // QUOTE_RULES).
  get canRevise(): boolean {
    const { job } = this;
    return job?.status === REQUEST_STATUS.IN_PROGRESS && job.priceStatus === PRICE_STATUS.ACCEPTED;
  }

  // The revised price waiting on the customer, for display only; null with none.
  get revisionSent(): string | null {
    const { job } = this;
    return job?.status === REQUEST_STATUS.IN_PROGRESS && job.priceStatus === PRICE_STATUS.PROPOSED
      ? job.revisedPrice
      : null;
  }

  get quoteButtonLabel(): string {
    return this.job?.priceStatus === PRICE_STATUS.DECLINED ? 'Send a new quote' : 'Send a quote';
  }

  // The job done and paid, summed up in place of the next step.
  get record(): JobRecord | null {
    const { job } = this;
    return job === null ? null : jobRecord(job, this.priceSummary?.price ?? null);
  }

  // The price the customer has: a quote waiting on them, or the agreed one.
  // Null with none, or after they declined. A revision waiting mid-job leaves
  // the agreed price in place, so that is what shows.
  get priceSummary(): { label: string; price: string } | null {
    const { job } = this;
    if (job === null || job.price === null) return null;
    if (job.priceStatus !== PRICE_STATUS.PROPOSED && job.priceStatus !== PRICE_STATUS.ACCEPTED) {
      return null;
    }
    const label = job.status === REQUEST_STATUS.PENDING ? 'Quote sent' : 'Agreed price';
    return { label, price: job.price };
  }

  // Whether the job waits on the provider: a request to quote, or to quote
  // again after a decline. The next-step card is filled while it does.
  get isYourTurn(): boolean {
    const { job } = this;
    return job !== null && isYourTurn(job.status, job.priceStatus, REQUEST_ACTOR_ROLE.PROVIDER);
  }

  // Where the job stands and what the provider does next, under the status;
  // it also says why the footer is empty while the customer has to answer.
  // Null where the status band says it all. A method, as proposalExpired.
  nextStep(now: Date = new Date()): string | null {
    const { job } = this;
    if (job === null) return null;
    const name = job.otherPartyName;
    if (this.proposal !== null) {
      return proposalLine(this.proposal, name, this.proposalExpired(now));
    }
    const visit = this.nextVisit;
    if (visit !== null && this.isMissed(now)) {
      return `Did this visit happen? It was booked for ${bookedWindow(visit)} and never started.`;
    }
    if (visit !== null && this.isRunningLate(now)) {
      return `This visit was booked for ${formatTime(visit.scheduledStart)} and hasn't started. Start it when you arrive. If you're running late, call ${name} or propose a new time.`;
    }
    const amount = job.price === null ? '' : ` ${formatPrice(job.price)}`;
    const quote =
      job.price === null
        ? 'your quote'
        : this.isFreeJob
          ? 'your free quote'
          : `your quote of${amount}`;
    const scheduled = job.visits.find(({ status }) => status === VISIT_STATUS.SCHEDULED);
    const when =
      scheduled === undefined
        ? null
        : `${formatDay(scheduled.scheduledStart)}, ${formatTime(scheduled.scheduledStart)}`;
    switch (job.status) {
      case REQUEST_STATUS.PENDING:
        if (job.priceStatus === PRICE_STATUS.PROPOSED) {
          return `Waiting for ${name} to accept ${quote}.`;
        }
        if (job.priceStatus === PRICE_STATUS.DECLINED) {
          return `${name} declined ${quote}. Send a new one or decline the request.`;
        }
        if (job.returnOf !== null) {
          const cap = job.returnOf.price;
          return isFree(cap)
            ? `${name} asks you to come back: the earlier job wasn't right. It was free, so this one is too.`
            : `${name} asks you to come back: the earlier job wasn't right. Quote it free or below ${formatPrice(cap)}.`;
        }
        return `${name} is waiting for your quote.`;
      case REQUEST_STATUS.SCHEDULED:
        return when === null ? null : `Booked for ${when}. Start the job when you arrive.`;
      case REQUEST_STATUS.IN_PROGRESS:
        if (job.priceStatus === PRICE_STATUS.PROPOSED && job.revisedPrice !== null) {
          const offer = isFree(job.revisedPrice)
            ? 'your offer to do it for free'
            : `the new price of ${formatPrice(job.revisedPrice)}`;
          return `Waiting for ${name} to accept ${offer}. You can complete the job once they answer.`;
        }
        if (isOnlyOpenVisitRunning(job)) {
          const started = visit?.actualStart ?? null;
          if (started !== null && this.isLongRunning(now)) {
            return `Started ${formatDay(started)}, ${formatTime(started)}. If the work is done, mark the job complete; if it needs another day, add a follow-up visit.`;
          }
          return 'Visit under way. Mark the job complete when the work is done, or add a follow-up visit.';
        }
        return when === null ? null : `Next visit: ${when}. Start it when you arrive.`;
      case REQUEST_STATUS.COMPLETED:
        if (this.isFreeJob) return "Job done. It was free, so there's nothing to collect.";
        return job.paidAt === null
          ? `Job done. Mark it paid once ${name} pays you${amount} in cash.`
          : `Paid in cash on ${formatDate(job.paidAt)}. Nothing left to do.`;
      // The status band says it all.
      case REQUEST_STATUS.REJECTED:
      case REQUEST_STATUS.CANCELLED:
        return null;
    }
  }

  get canEditParts(): boolean {
    return this.job !== null && PARTS_EDITABLE.has(this.job.status);
  }

  get parts(): RequestItem[] {
    return this.brief?.items ?? [];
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

  // What the customer wrote and photographed, without the AI's replies.
  get customerMessages(): IntakeMessage[] {
    return (this.brief?.messages ?? []).filter(
      (message) => message.sender === MESSAGE_SENDER.CUSTOMER,
    );
  }

  get diagnosis(): IntakeDiagnosis | null {
    return this.brief?.diagnosis ?? null;
  }

  // What the AI noticed, each with where in the customer's photos it was
  // seen, when it was.
  get observations(): ObservationView[] {
    if (this.diagnosis === null) return [];
    return observationViews(
      this.diagnosis,
      this.customerMessages.flatMap(({ photos }) => photos),
    );
  }

  // The diagnosis finished after the customer booked, so the booking didn't
  // use it (fixify-server docs/ai-plan.md §7).
  get isLateDiagnosis(): boolean {
    return this.diagnosis !== null && this.brief?.isLate === true;
  }

  // Runs on every focus. Another job starts from nothing.
  open(id: string): Promise<void> {
    if (id !== this.jobId) {
      this.clear();
      this.jobId = id;
    }
    this.actionError = null;
    this.failedAction = null;
    return this.refresh();
  }

  async refresh(): Promise<void> {
    const id = this.jobId;
    if (id === null) return;
    const seq = ++this.loadSeq;
    this.isLoading = true;
    this.error = null;
    this.calendarError = null;
    this.directionsError = null;
    try {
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

  // A normal request is declined with no body (from a confirm dialog). A
  // return visit is sent with the picked reason and note, nothing until they
  // are valid (the Decline screen shows why). True when the server took it.
  async reject(): Promise<boolean> {
    if (!this.isReturnVisit) return this.act('reject', (id) => rejectRequest(id));
    const body = this.declineForm.body();
    if (body === null) return false;
    const submit = this.declineSubmit;
    submit.begin();
    const sent = await this.act('reject', (id) => rejectRequest(id, body));
    if (sent) submit.succeeded();
    else submit.failed();
    return sent;
  }

  // The Decline screen opens with no reason picked.
  openDecline(): void {
    this.declineForm.reset();
    this.declineSubmit.open();
  }

  // A refused decline, shown on the Decline screen.
  get declineError(): string | null {
    return this.failedAction === 'reject' ? this.actionError : null;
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

  async start(now: Date = new Date()): Promise<void> {
    await this.act('start', startRequest, now);
  }

  async complete(): Promise<void> {
    if (await this.act('complete', completeRequest)) {
      confirmHaptic();
      runInAction(() => {
        this.completed = true;
      });
    }
  }

  dismissCompleted(): void {
    this.completed = false;
  }

  async markPaid(): Promise<void> {
    if (await this.act('markPaid', markRequestPaid)) confirmHaptic();
  }

  // The answers to the customer's new time for the next visit, and the
  // provider's own withdrawn. Each is for the visit on screen when tapped.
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

  async addToCalendar(): Promise<void> {
    const { job, nextVisit: visit } = this;
    if (job === null || visit === null || !this.canAddToCalendar) return;
    this.calendarError = null;
    try {
      await addVisitToCalendar({
        title: `Fixify: ${job.categoryName} for ${job.otherPartyName}`,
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
    this.completed = false;
    this.calendarError = null;
    this.directionsError = null;
    this.callError = null;
    this.cancelChoice.reset();
    this.declineForm.reset();
    this.declineSubmit.reset();
    this.playback.reset();
  }

  // The dialer with the customer's number, as JobStore.call.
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

  // Google Maps at the customer's pin (the app, else the browser).
  async openDirections(): Promise<void> {
    const { pin } = this;
    if (pin === null) return;
    this.directionsError = null;
    try {
      await openUrl(directionsUrl(pin));
    } catch {
      runInAction(() => {
        this.directionsError = DIRECTIONS_ERROR_MESSAGE;
      });
    }
  }

  // Sent once, never retried. Success or failure, the job is fetched again,
  // and the action stays in flight until that refetch settles. True when the
  // server took the action.
  private async act(
    action: ProviderJobAction,
    send: (id: string) => Promise<unknown>,
    now: Date = new Date(),
  ): Promise<boolean> {
    const id = this.jobId;
    const visit = this.nextVisit;
    const visitStart = visit?.status === VISIT_STATUS.SCHEDULED ? visit.scheduledStart : null;
    if (id === null || this.actionInFlight !== null) return false;
    this.actionInFlight = action;
    this.actionError = null;
    this.failedAction = null;
    let sent = true;
    try {
      await send(id);
    } catch (err) {
      sent = false;
      if (id !== this.jobId) return false;
      runInAction(() => {
        this.actionError = actionErrorMessage(action, err, visitStart, now);
        this.failedAction = action;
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

export const providerJobStore = new ProviderJobStore();
authStore.onSignOut(() => providerJobStore.reset());
