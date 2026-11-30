import type { EventEntry } from '@/api/requests';
import type { IconName } from '@/components/ui/Icon';
import type { IconBadgeTone } from '@/components/ui/IconBadge';
import { formatSlotStart, isWallClock } from '@/lib/dateTime';
import {
  CANCEL_REASON,
  isEnumValue,
  JOB_EVENT_TYPE,
  PHOTO_KIND,
  REJECT_REASON,
  REQUEST_ACTOR_ROLE,
  type CancelReason,
  type JobEventType,
  type RejectReason,
  type RequestActorRole,
} from '@/lib/enums';
import { formatPrice, isPrice } from '@/lib/price';

// The one place a job event becomes words: the timeline on both job screens,
// and the notification feed. `details` holds only the fields the server
// whitelists per type (fixify-server src/libraries/event-entries.ts PUBLIC_DETAILS); a
// field that is missing or malformed leaves the text without it. An unknown
// type reads "Job updated", never a blank row. Prices are shown as sent,
// never derived (fixify-server CLAUDE.md: the agreed price is the request's).

// Checked when a response arrives, by the timeline and the notification feed.
// An unknown type is kept and shown as a generic entry; a malformed time or
// actor is a bug to surface.
export function isWellFormedEntry(entry: EventEntry): boolean {
  return (
    isWallClock(entry.at) && (entry.actor === null || isEnumValue(REQUEST_ACTOR_ROLE, entry.actor))
  );
}

export interface EventLine {
  text: string;
  // "You" for the viewer's own actions, the other party's name otherwise;
  // null once the acting account is gone, or when the server acted
  // (request_expired). Never shown as a missing user.
  who: string | null;
}

function text(details: EventEntry['details'], key: string): string | null {
  const value = details?.[key];
  return typeof value === 'string' ? value : null;
}

function price(details: EventEntry['details'], key: string): string | null {
  const value = text(details, key);
  return value !== null && isPrice(value) ? formatPrice(value) : null;
}

function time(details: EventEntry['details'], key: string): string | null {
  const value = text(details, key);
  return value !== null && isWallClock(value) ? formatSlotStart(value) : null;
}

// "Paid in cash: $40.00", or the bare text without the value.
function withValue(label: string, value: string | null, separator = ': ', bare = label): string {
  return value === null ? bare : `${label}${separator}${value}`;
}

const PHOTO_WORDS: Record<string, string> = {
  [PHOTO_KIND.BEFORE]: 'before ',
  [PHOTO_KIND.AFTER]: 'after ',
};

function photosText(details: EventEntry['details']): string {
  const count = details?.count;
  if (typeof count !== 'number') return 'Photos added';
  const kind = PHOTO_WORDS[text(details, 'kind') ?? ''] ?? '';
  return `${count} ${kind}photo${count === 1 ? '' : 's'} added`;
}

function quoteText(details: EventEntry['details']): string {
  const revised = price(details, 'revisedPrice');
  if (revised === null) return withValue('Quote', price(details, 'price'), ': ', 'Quote sent');
  const reason = text(details, 'reason');
  return reason ? `New price: ${revised} · ${reason}` : `New price: ${revised}`;
}

// A cancel's reason in neutral words: who cancelled shows beside the line.
// Other has none; its note says it.
const CANCEL_WORDS: Record<CancelReason, string | null> = {
  [CANCEL_REASON.CHANGED_PLANS]: 'plans changed',
  [CANCEL_REASON.FOUND_SOMEONE_ELSE]: 'found someone else',
  [CANCEL_REASON.PROVIDER_NO_SHOW]: "provider didn't come",
  [CANCEL_REASON.CANNOT_MAKE_IT]: "couldn't make it",
  [CANCEL_REASON.CUSTOMER_NO_SHOW]: "customer wasn't there",
  [CANCEL_REASON.JOB_NOT_SUITABLE]: 'job not suitable',
  [CANCEL_REASON.OTHER]: null,
};

// "Job cancelled · plans changed · <note>"; "Cancelled late" inside the
// cancel window. A cancel from before reasons reads "Job cancelled".
function cancelledText(details: EventEntry['details']): string {
  const reason = text(details, 'reason');
  const words = reason !== null && isEnumValue(CANCEL_REASON, reason) ? CANCEL_WORDS[reason] : null;
  const label = details?.late === true ? 'Cancelled late' : 'Job cancelled';
  return [label, words, text(details, 'note')].filter((part) => part !== null).join(' · ');
}

// Why a return visit was declined, in neutral words; other has none, its
// note says it. Both null on a normal request's reject (no details).
const REJECT_WORDS: Record<RejectReason, string | null> = {
  [REJECT_REASON.NOT_RELATED_TO_MY_WORK]: 'not about the earlier job',
  [REJECT_REASON.CANNOT_COME]: "couldn't come",
  [REJECT_REASON.OTHER]: null,
};

export interface RejectedReason {
  words: string | null;
  note: string | null;
}

export function rejectedReason(details: EventEntry['details']): RejectedReason {
  const reason = text(details, 'reason');
  const words = reason !== null && isEnumValue(REJECT_REASON, reason) ? REJECT_WORDS[reason] : null;
  return { words, note: text(details, 'note') };
}

// "Job declined · not about the earlier job · <note>"; "Job declined" alone
// on a normal request.
function rejectedText(details: EventEntry['details']): string {
  const { words, note } = rejectedReason(details);
  return ['Job declined', words, note].filter((part) => part !== null).join(' · ');
}

// The customer's headline on a declined return visit, with the provider's
// reason once the timeline has it.
export function declinedReturnLine(name: string, entries: readonly EventEntry[]): string {
  const rejected = entries.find(({ type }) => type === JOB_EVENT_TYPE.REQUEST_REJECTED);
  const { words, note } = rejectedReason(rejected?.details ?? null);
  const line = `${name} declined the return visit${words === null ? '' : `: ${words}`}.`;
  return note === null ? line : `${line} Their note: ${note}`;
}

function eventText({ type, details }: EventEntry): string {
  switch (type) {
    case JOB_EVENT_TYPE.REQUEST_CREATED:
      return 'Request sent';
    case JOB_EVENT_TYPE.QUOTE_PROPOSED:
      return quoteText(details);
    case JOB_EVENT_TYPE.QUOTE_ACCEPTED:
      return withValue('Price accepted', price(details, 'price'));
    case JOB_EVENT_TYPE.QUOTE_DECLINED:
      return withValue(
        'New price declined',
        price(details, 'declinedPrice'),
        ': ',
        'Price declined',
      );
    case JOB_EVENT_TYPE.REQUESTED_START_CHANGED: {
      const changed = withValue('Time changed', time(details, 'to'), ' to ');
      // A quote was out: the new time needs a new one.
      return details?.quoteReset === true ? `${changed} · quote withdrawn` : changed;
    }
    case JOB_EVENT_TYPE.REQUEST_STARTED:
      return 'Job started';
    case JOB_EVENT_TYPE.REQUEST_COMPLETED:
      return 'Job completed';
    case JOB_EVENT_TYPE.REQUEST_PAID:
      return withValue('Paid in cash', price(details, 'price'));
    case JOB_EVENT_TYPE.REQUEST_REJECTED:
      return rejectedText(details);
    case JOB_EVENT_TYPE.REQUEST_CANCELLED:
      return cancelledText(details);
    case JOB_EVENT_TYPE.REQUEST_EXPIRED:
      return 'Expired: the requested time passed with no booking';
    case JOB_EVENT_TYPE.REQUEST_AUTO_REJECTED:
      // The provider is the actor (their quote took the time), so the row
      // reads "You" on their side and their name on the customer's.
      return 'Time taken by another quote';
    case JOB_EVENT_TYPE.REVIEW_CREATED:
      return 'Review left';
    case JOB_EVENT_TYPE.PHOTOS_ADDED:
      return photosText(details);
    case JOB_EVENT_TYPE.VISIT_ADDED:
      return withValue(
        'Follow-up visit',
        time(details, 'scheduledStart'),
        ': ',
        'Follow-up visit added',
      );
    case JOB_EVENT_TYPE.VISIT_RESCHEDULED:
      return withValue('Visit moved', time(details, 'to'), ' to ');
    case JOB_EVENT_TYPE.VISIT_RESCHEDULE_PROPOSED:
      return withValue('New time proposed', time(details, 'proposedStart'));
    case JOB_EVENT_TYPE.VISIT_RESCHEDULE_DECLINED:
      return 'New time declined';
    case JOB_EVENT_TYPE.VISIT_RESCHEDULE_WITHDRAWN:
      return 'New time withdrawn';
    case JOB_EVENT_TYPE.REQUEST_ITEMS_UPDATED:
      return 'Parts list updated';
    default:
      return 'Job updated';
  }
}

export function eventLine(
  entry: EventEntry,
  viewerRole: RequestActorRole,
  otherPartyName: string,
): EventLine {
  const who = entry.actor === null ? null : entry.actor === viewerRole ? 'You' : otherPartyName;
  return { text: eventText(entry), who };
}

// The mark beside a notification: a glyph for what happened, green for a step
// forward (agreed, done, paid, reviewed), blue for the rest. An unknown
// type gets the bell.
export interface EventMark {
  icon: IconName;
  tone: IconBadgeTone;
}

const FORWARD = 'secondary';
const OTHER = 'primary';

const EVENT_MARKS: Record<JobEventType, EventMark> = {
  [JOB_EVENT_TYPE.REQUEST_CREATED]: { icon: 'document-text-outline', tone: OTHER },
  [JOB_EVENT_TYPE.QUOTE_PROPOSED]: { icon: 'pricetag-outline', tone: OTHER },
  [JOB_EVENT_TYPE.QUOTE_ACCEPTED]: { icon: 'checkmark-circle-outline', tone: FORWARD },
  [JOB_EVENT_TYPE.QUOTE_DECLINED]: { icon: 'close-circle-outline', tone: OTHER },
  [JOB_EVENT_TYPE.REQUESTED_START_CHANGED]: { icon: 'time-outline', tone: OTHER },
  [JOB_EVENT_TYPE.REQUEST_STARTED]: { icon: 'play-circle-outline', tone: OTHER },
  [JOB_EVENT_TYPE.REQUEST_COMPLETED]: { icon: 'checkmark-done-outline', tone: FORWARD },
  [JOB_EVENT_TYPE.REQUEST_PAID]: { icon: 'cash-outline', tone: FORWARD },
  [JOB_EVENT_TYPE.REQUEST_REJECTED]: { icon: 'close-circle-outline', tone: OTHER },
  [JOB_EVENT_TYPE.REQUEST_CANCELLED]: { icon: 'ban-outline', tone: OTHER },
  [JOB_EVENT_TYPE.REQUEST_EXPIRED]: { icon: 'time-outline', tone: OTHER },
  [JOB_EVENT_TYPE.REQUEST_AUTO_REJECTED]: { icon: 'close-circle-outline', tone: OTHER },
  [JOB_EVENT_TYPE.REVIEW_CREATED]: { icon: 'star-outline', tone: FORWARD },
  [JOB_EVENT_TYPE.PHOTOS_ADDED]: { icon: 'images-outline', tone: OTHER },
  [JOB_EVENT_TYPE.VISIT_ADDED]: { icon: 'calendar-outline', tone: OTHER },
  [JOB_EVENT_TYPE.VISIT_RESCHEDULED]: { icon: 'calendar-outline', tone: OTHER },
  [JOB_EVENT_TYPE.VISIT_RESCHEDULE_PROPOSED]: { icon: 'calendar-outline', tone: OTHER },
  [JOB_EVENT_TYPE.VISIT_RESCHEDULE_DECLINED]: { icon: 'calendar-outline', tone: OTHER },
  [JOB_EVENT_TYPE.VISIT_RESCHEDULE_WITHDRAWN]: { icon: 'calendar-outline', tone: OTHER },
  [JOB_EVENT_TYPE.REQUEST_ITEMS_UPDATED]: { icon: 'list-outline', tone: OTHER },
};

const UNKNOWN_MARK: EventMark = { icon: 'notifications-outline', tone: OTHER };

export function eventMark(type: string): EventMark {
  return isEnumValue(JOB_EVENT_TYPE, type) ? EVENT_MARKS[type] : UNKNOWN_MARK;
}

// One timeline row: what happened, then who and when ("You · Tue 20 Oct, 9:00").
export interface TimelineRow {
  key: string;
  text: string;
  meta: string;
}

export function timelineItems(
  entries: readonly EventEntry[],
  viewerRole: RequestActorRole,
  otherPartyName: string,
): TimelineRow[] {
  return entries.map((entry) => {
    const { text, who } = eventLine(entry, viewerRole, otherPartyName);
    const when = formatSlotStart(entry.at);
    return { key: entry.id, text, meta: who === null ? when : `${who} · ${when}` };
  });
}
