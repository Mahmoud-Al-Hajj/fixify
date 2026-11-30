import {
  AUTO_REJECT_REASON,
  JOB_EVENT_TYPE,
  PRICE_STATUS,
  REQUEST_ACTOR_ROLE,
  REQUEST_STATUS,
  VISIT_STATUS,
  type AutoRejectReason,
  type PriceStatus,
  type RequestActorRole,
  type RequestStatus,
  type VisitStatus,
} from '@/lib/enums';
import { formatDay, formatTime, formatTimeRange, hasPassed } from '@/lib/dateTime';
import { formatPrice, isFree } from '@/lib/price';
import type { ColorPath } from '@/theme/types';

// The one place a job's status becomes words and a color, worded for the
// side looking at it. The quote has its own state, so a pending or
// in-progress job reads differently while a price waits; there is no
// "quoted" status. A request doesn't say who cancelled it, so neither does
// the label.

export interface Tone {
  color: ColorPath;
  background: ColorPath;
}

export interface JobStatusView extends Tone {
  label: string;
}

// Still moving, finished, or ended without being done: green, blue and gray,
// as the status bands in "Scheduled appointments with tasker.png". The green
// text is a shade darker than the design's so it passes WCAG AA on its tint.
// Also the diagnosis card's confidence band (lib/confidence).
export const ACTIVE: Tone = { color: 'secondary.ink', background: 'secondary.tint' };
export const COMPLETED: Tone = { color: 'primary.default', background: 'primary.tint' };
export const ENDED: Tone = { color: 'textMuted.default', background: 'surface.subtle' };
// The user's move: solid brand blue, so it stands out from the tinted bands
// (5.70:1). The label still says what to do, so color is never the only cue.
export const ACTION: Tone = { color: 'text.inverse', background: 'primary.default' };

// The job waits on this side: a quote or new price for the customer to
// answer, or a request for the provider to quote (again, after a decline).
// Urgent changes only the order, not whose turn it is.
export function isYourTurn(
  status: RequestStatus,
  priceStatus: PriceStatus,
  role: RequestActorRole,
): boolean {
  if (role === REQUEST_ACTOR_ROLE.CUSTOMER) {
    return (
      priceStatus === PRICE_STATUS.PROPOSED &&
      (status === REQUEST_STATUS.PENDING || status === REQUEST_STATUS.IN_PROGRESS)
    );
  }
  return status === REQUEST_STATUS.PENDING && priceStatus !== PRICE_STATUS.PROPOSED;
}

// What a job's card needs to name its next move.
export interface YourTurnJob {
  status: RequestStatus;
  priceStatus: PriceStatus;
  price: string | null;
  revisedPrice: string | null;
  nextVisit: (ProposalFields & { status: VisitStatus }) | null;
}

// A new time for the job's next visit, proposed by the other side and still
// open: only a scheduled visit on a booked or under-way job can move
// (fixify-server src/libraries/visit-rules.ts assertRescheduleAction).
function newTimeWaitsOn(job: YourTurnJob, role: RequestActorRole): VisitProposal | null {
  const visit = job.nextVisit;
  if (
    visit === null ||
    visit.status !== VISIT_STATUS.SCHEDULED ||
    (job.status !== REQUEST_STATUS.SCHEDULED && job.status !== REQUEST_STATUS.IN_PROGRESS)
  ) {
    return null;
  }
  const proposal = visitProposal(visit, role);
  return proposal !== null && !proposal.isMine ? proposal : null;
}

// The job waits on this side for anything: a quote turn, or a new time to
// answer. What the lists order, count and lead with.
export function waitsOnYou(job: YourTurnJob, role: RequestActorRole): boolean {
  return isYourTurn(job.status, job.priceStatus, role) || newTimeWaitsOn(job, role) !== null;
}

// The one thing to do on a job that waits on this side, for its card in a
// list. Null when it isn't their turn. A price waiting mid-job is the revised
// one; a price waiting comes before a new time.
export function yourTurnAction(job: YourTurnJob, role: RequestActorRole): string | null {
  if (!isYourTurn(job.status, job.priceStatus, role)) {
    const proposal = newTimeWaitsOn(job, role);
    return proposal === null
      ? null
      : `Review the new time: ${formatDay(proposal.start)}, ${formatTime(proposal.start)}`;
  }
  if (role === REQUEST_ACTOR_ROLE.PROVIDER) {
    return job.priceStatus === PRICE_STATUS.DECLINED ? 'Send a new quote' : 'Send a quote';
  }
  const revised = job.status === REQUEST_STATUS.IN_PROGRESS;
  const price = revised ? job.revisedPrice : job.price;
  const action = revised ? 'Review the new price' : 'Review the quote';
  if (price === null) return action;
  if (isFree(price)) return revised ? 'Review the new price: free' : 'Review the free quote';
  return `${action} of ${formatPrice(price)}`;
}

// When a job in a list happens: its next visit, or the time asked for while
// no visit exists yet.
export function shownStart(job: {
  nextVisit: { scheduledStart: string } | null;
  requestedStart: string | null;
}): string | null {
  return job.nextVisit?.scheduledStart ?? job.requestedStart;
}

// "Plumbing with Nour": the job as a card names it.
export function jobTitle(job: { categoryName: string; otherPartyName: string }): string {
  return `${job.categoryName} with ${job.otherPartyName}`;
}

function view(label: string, tone: Tone): JobStatusView {
  return { label, ...tone };
}

function pendingLabel(priceStatus: PriceStatus, forCustomer: boolean): string {
  if (priceStatus === PRICE_STATUS.PROPOSED) return forCustomer ? 'Quote to review' : 'Quote sent';
  if (forCustomer) return 'Waiting for a quote';
  return priceStatus === PRICE_STATUS.DECLINED ? 'Quote declined' : 'New request';
}

// rejectReason SLOT_TAKEN: rejected because the provider quoted another
// request at an overlapping time, so it doesn't read as a decline.
export function jobStatusView(
  status: RequestStatus,
  priceStatus: PriceStatus,
  role: RequestActorRole,
  rejectReason: AutoRejectReason | null,
): JobStatusView {
  const forCustomer = role === REQUEST_ACTOR_ROLE.CUSTOMER;
  const moving = isYourTurn(status, priceStatus, role) ? ACTION : ACTIVE;
  switch (status) {
    case REQUEST_STATUS.PENDING:
      return view(pendingLabel(priceStatus, forCustomer), moving);
    case REQUEST_STATUS.SCHEDULED:
      return view('Booked', ACTIVE);
    case REQUEST_STATUS.IN_PROGRESS:
      if (priceStatus !== PRICE_STATUS.PROPOSED) return view('In progress', ACTIVE);
      return view(forCustomer ? 'New price to review' : 'New price sent', moving);
    case REQUEST_STATUS.COMPLETED:
      return view('Completed', COMPLETED);
    case REQUEST_STATUS.REJECTED:
      if (rejectReason === AUTO_REJECT_REASON.SLOT_TAKEN) return view('Time taken', ENDED);
      return view(forCustomer ? 'Declined by the provider' : 'You declined', ENDED);
    case REQUEST_STATUS.CANCELLED:
      return view('Cancelled', ENDED);
  }
}

// A pending request the server cancelled 24 h past its requested time: still
// `cancelled`, told apart only by its request_expired event. Cancelled is
// final, so the event anywhere in the timeline is enough.
export const EXPIRED: JobStatusView = view('Expired', ENDED);

export function hasExpired(status: RequestStatus, events: readonly { type: string }[]): boolean {
  return (
    status === REQUEST_STATUS.CANCELLED &&
    events.some(({ type }) => type === JOB_EVENT_TYPE.REQUEST_EXPIRED)
  );
}

// Minutes past a booked start before a visit not yet started reads as late
// (TaskRabbit's grace period).
export const LATE_AFTER_MINUTES = 15;

// The label beside its hourglass, the same on every screen.
export const RUNNING_LATE = 'Running late';

// The fields that say whether a booked visit has slipped.
interface BookedWindow {
  status: VisitStatus;
  scheduledStart: string;
  scheduledEnd: string;
}

// A booked visit still not started that long after its start, by the phone's
// clock, until its booked window ends (then it is missed). One under way, done
// or cancelled is never late.
export function isRunningLate(visit: BookedWindow | null, now: Date): boolean {
  return (
    visit?.status === VISIT_STATUS.SCHEDULED &&
    hasPassed(visit.scheduledStart, now, LATE_AFTER_MINUTES) &&
    !hasPassed(visit.scheduledEnd, now)
  );
}

// The label once the whole booked window has passed with no start, the same
// on every screen.
export const MISSED_VISIT = 'Missed visit';

// A booked visit whose window ended with no start, by the phone's clock. The
// server still allows a late start (it may have happened, unrecorded), so this
// only changes what the screens say and ask.
export function isMissedVisit(visit: BookedWindow | null, now: Date): boolean {
  return visit?.status === VISIT_STATUS.SCHEDULED && hasPassed(visit.scheduledEnd, now);
}

// What a booked visit that slipped reads as beside its hourglass: missed once
// its window ended, running late before that, else null.
export function visitSlip(visit: BookedWindow | null, now: Date): string | null {
  if (isMissedVisit(visit, now)) return MISSED_VISIT;
  return isRunningLate(visit, now) ? RUNNING_LATE : null;
}

// "Mon 23 Nov, 22:30 – 23:30": a missed visit named in full, since it may be
// days old.
export function bookedWindow(visit: { scheduledStart: string; scheduledEnd: string }): string {
  return `${formatDay(visit.scheduledStart)}, ${formatTimeRange(visit.scheduledStart, visit.scheduledEnd)}`;
}

// Hours a visit may run before the provider is reminded to complete the job
// or add a follow-up (which finishes it).
export const LONG_VISIT_HOURS = 24;

// A visit under way that long after it started, by the phone's clock.
export function isLongRunning(
  visit: { status: VisitStatus; actualStart: string | null } | null,
  now: Date,
): boolean {
  return (
    visit?.status === VISIT_STATUS.IN_PROGRESS &&
    visit.actualStart !== null &&
    hasPassed(visit.actualStart, now, LONG_VISIT_HOURS * 60)
  );
}

// The fields of a visit that hold an open reschedule proposal.
export interface ProposalFields {
  proposedStart: string | null;
  proposedBy: RequestActorRole | null;
}

export interface VisitProposal {
  // The proposed start, wall-clock; the visit would keep its length.
  start: string;
  // Proposed by the side looking: they may withdraw it. Otherwise they answer.
  isMine: boolean;
}

// A visit's open proposal as one side sees it, or null when none is open.
export function visitProposal(visit: ProposalFields, role: RequestActorRole): VisitProposal | null {
  if (visit.proposedStart === null || visit.proposedBy === null) return null;
  return { start: visit.proposedStart, isMine: visit.proposedBy === role };
}

// The next-step line while a proposal is open, the same on both sides;
// `name` is the other party's. A passed time can only be declined or withdrawn.
export function proposalLine(
  { start, isMine }: VisitProposal,
  name: string,
  expired: boolean,
): string {
  if (expired) {
    return isMine ? 'The time you proposed has passed.' : `The time ${name} proposed has passed.`;
  }
  const when = `${formatDay(start)}, ${formatTime(start)}`;
  return isMine
    ? `You proposed ${when}. Waiting for ${name} to answer.`
    : `${name} proposed a new time: ${when}.`;
}

// One visit's state, in the job's visit list.
const VISIT_LABELS: Record<VisitStatus, string> = {
  [VISIT_STATUS.SCHEDULED]: 'Scheduled',
  [VISIT_STATUS.EN_ROUTE]: 'On the way',
  [VISIT_STATUS.IN_PROGRESS]: 'In progress',
  [VISIT_STATUS.DONE]: 'Done',
  [VISIT_STATUS.CANCELLED]: 'Cancelled',
};

// The stages a job moves through, as `ui/StatusSteps` shows them under the
// status (docs/ui-research-3-2026-11-17.md). The quote is not a stage: there is no "quoted"
// status.
export const JOB_STEPS = ['Requested', 'Booked', 'In progress', 'Done'] as const;

const STEP_OF_STATUS: Record<RequestStatus, number | null> = {
  [REQUEST_STATUS.PENDING]: 0,
  [REQUEST_STATUS.SCHEDULED]: 1,
  [REQUEST_STATUS.IN_PROGRESS]: 2,
  // Every step behind it.
  [REQUEST_STATUS.COMPLETED]: JOB_STEPS.length,
  // Ends, not stages: the status band says it alone.
  [REQUEST_STATUS.REJECTED]: null,
  [REQUEST_STATUS.CANCELLED]: null,
};

// The step under way, JOB_STEPS.length once done, null for an ended job.
export function jobStep(status: RequestStatus): number | null {
  return STEP_OF_STATUS[status];
}

export function visitStatusLabel(status: VisitStatus): string {
  return VISIT_LABELS[status];
}

// The end of a job, done and paid, summed up at the top of its screen.
export interface JobRecord {
  completedAt: string;
  // Null on a free job: nothing was paid.
  paidAt: string | null;
  price: string;
  visitCount: number;
}

interface RecordFields {
  status: RequestStatus;
  completedAt: string | null;
  paidAt: string | null;
  visits: readonly unknown[];
}

// Null until the job is completed and paid (a free job, once completed), and
// while a date or the price is missing. price is the agreed price the screen
// already shows.
export function jobRecord(job: RecordFields, price: string | null): JobRecord | null {
  const { status, completedAt, paidAt, visits } = job;
  if (status !== REQUEST_STATUS.COMPLETED) return null;
  if (completedAt === null || price === null) return null;
  if (paidAt === null && !isFree(price)) return null;
  return { completedAt, paidAt, price, visitCount: visits.length };
}

// A visit still to happen or under way: neither done nor cancelled.
export function isOpenVisit(status: VisitStatus): boolean {
  return status !== VISIT_STATUS.DONE && status !== VISIT_STATUS.CANCELLED;
}
