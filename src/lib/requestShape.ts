import type { IntakeMessage } from '@/api/intake';
import type { IssueCard, RequestVisit, ReturnOf, ServiceRequest } from '@/api/requests';
import { isWallClock } from '@/lib/dateTime';
import { isWellFormedDiagnosis } from '@/lib/diagnosis';
import {
  AI_STATUS,
  AUTO_REJECT_REASON,
  isEnumValue,
  ITEM_SOURCE,
  MESSAGE_SENDER,
  PRICE_STATUS,
  REQUEST_ACTOR_ROLE,
  REQUEST_STATUS,
  VISIT_STATUS,
} from '@/lib/enums';
import { isPrice } from '@/lib/price';

function isTimeOrNull(value: string | null): boolean {
  return value === null || isWallClock(value);
}

function isPriceOrNull(value: string | null): boolean {
  return value === null || isPrice(value);
}

// Checked when a response arrives, so an unknown status, or a price or time
// the formatters would refuse, becomes the store's error instead of a raw
// value or a throw while rendering. Shared by the job list and both job stores.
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
    isTimeOrNull(request.completedAt) &&
    (request.rejectReason === null || isEnumValue(AUTO_REJECT_REASON, request.rejectReason))
  );
}

// The job a return visit is for, or the return match before booking.
export function isWellFormedReturnOf(returnOf: ReturnOf | null): boolean {
  return returnOf === null || (isPrice(returnOf.price) && isWallClock(returnOf.completedAt));
}

// A voice note is missing (a server before voice notes), null, or a route
// with the server-measured 1–60 s.
function isWellFormedAudio(audio: IntakeMessage['audio']): boolean {
  return (
    audio === undefined ||
    audio === null ||
    (typeof audio.url === 'string' &&
      Number.isInteger(audio.seconds) &&
      audio.seconds >= 1 &&
      audio.seconds <= 60)
  );
}

function isWellFormedMessage(message: IntakeMessage): boolean {
  return (
    isEnumValue(MESSAGE_SENDER, message.sender) &&
    isWallClock(message.createdAt) &&
    isWellFormedAudio(message.audio)
  );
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
