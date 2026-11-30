// The server's enum vocabularies the client uses, mirrored in one place. Each
// cites the fixify-server constant it copies.

// fixify-server src/constants/provider-sort.ts PROVIDER_SORT. Query values for
// GET /providers?sort=.
export const PROVIDER_SORT = {
  RATING: 'rating',
  PRICE: 'price',
  AVAILABILITY: 'availability',
} as const;

export type ProviderSort = (typeof PROVIDER_SORT)[keyof typeof PROVIDER_SORT];

// fixify-server src/constants/request-status.ts REQUEST_STATUS. A request's status.
export const REQUEST_STATUS = {
  PENDING: 'pending',
  SCHEDULED: 'scheduled',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
} as const;

export type RequestStatus = (typeof REQUEST_STATUS)[keyof typeof REQUEST_STATUS];

// fixify-server src/constants/price-status.ts PRICE_STATUS. Quote state, separate from
// the status.
export const PRICE_STATUS = {
  NONE: 'none',
  PROPOSED: 'proposed',
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
} as const;

export type PriceStatus = (typeof PRICE_STATUS)[keyof typeof PRICE_STATUS];

// fixify-server src/constants/service-type.ts SERVICE_TYPE.
export const SERVICE_TYPE = {
  REPAIR: 'repair',
  INSTALLATION: 'installation',
  MAINTENANCE: 'maintenance',
  INSPECTION: 'inspection',
  OTHER: 'other',
} as const;

export type ServiceType = (typeof SERVICE_TYPE)[keyof typeof SERVICE_TYPE];

// fixify-server src/constants/ai-status.ts AI_STATUS. An intake session's analysis
// state.
export const AI_STATUS = {
  NONE: 'none',
  PENDING: 'pending',
  DONE: 'done',
  FAILED: 'failed',
} as const;

export type AiStatus = (typeof AI_STATUS)[keyof typeof AI_STATUS];

// fixify-server src/constants/message-sender.ts MESSAGE_SENDER. Who wrote an intake
// message.
export const MESSAGE_SENDER = {
  CUSTOMER: 'customer',
  AI: 'ai',
} as const;

export type MessageSender = (typeof MESSAGE_SENDER)[keyof typeof MESSAGE_SENDER];

// fixify-server src/libraries/ai/diagnosis-schema.ts CONFIDENCE_LEVELS. How sure the
// diagnosis is.
export const CONFIDENCE = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
} as const;

export type Confidence = (typeof CONFIDENCE)[keyof typeof CONFIDENCE];

// fixify-server src/libraries/ai/diagnosis-schema.ts MISSING_INFO_KINDS. What a diagnosis
// says would settle it: a photo or a detail.
export const MISSING_INFO_KIND = {
  PHOTO: 'photo',
  DETAIL: 'detail',
} as const;

export type MissingInfoKind = (typeof MISSING_INFO_KIND)[keyof typeof MISSING_INFO_KIND];

// fixify-server src/constants/visit-status.ts VISIT_STATUS. A visit's state. en_route is
// the server's word; nothing in the app sets it.
export const VISIT_STATUS = {
  SCHEDULED: 'scheduled',
  EN_ROUTE: 'en_route',
  IN_PROGRESS: 'in_progress',
  DONE: 'done',
  CANCELLED: 'cancelled',
} as const;

export type VisitStatus = (typeof VISIT_STATUS)[keyof typeof VISIT_STATUS];

// fixify-server src/constants/request-status.ts REQUEST_ACTOR_ROLE. A party to a request:
// GET /requests?role= and a visit's proposedBy.
export const REQUEST_ACTOR_ROLE = {
  CUSTOMER: 'customer',
  PROVIDER: 'provider',
} as const;

export type RequestActorRole = (typeof REQUEST_ACTOR_ROLE)[keyof typeof REQUEST_ACTOR_ROLE];

// fixify-server src/constants/job-event-type.ts JOB_EVENT_TYPE. One entry on a job's
// timeline and in the notification feed. New types arrive without the client
// changing, so an unknown one is shown as a generic entry, never dropped.
export const JOB_EVENT_TYPE = {
  REQUEST_CREATED: 'request_created',
  REQUEST_REJECTED: 'request_rejected',
  REQUEST_CANCELLED: 'request_cancelled',
  REQUEST_STARTED: 'request_started',
  REQUEST_COMPLETED: 'request_completed',
  REQUEST_PAID: 'request_paid',
  REQUESTED_START_CHANGED: 'requested_start_changed',
  QUOTE_PROPOSED: 'quote_proposed',
  QUOTE_ACCEPTED: 'quote_accepted',
  QUOTE_DECLINED: 'quote_declined',
  REVIEW_CREATED: 'review_created',
  REQUEST_ITEMS_UPDATED: 'request_items_updated',
  VISIT_RESCHEDULE_PROPOSED: 'visit_reschedule_proposed',
  VISIT_RESCHEDULED: 'visit_rescheduled',
  VISIT_RESCHEDULE_DECLINED: 'visit_reschedule_declined',
  VISIT_RESCHEDULE_WITHDRAWN: 'visit_reschedule_withdrawn',
  VISIT_ADDED: 'visit_added',
  PHOTOS_ADDED: 'photos_added',
  // The server cancelled a pending request 24 h past its requested start; no actor.
  REQUEST_EXPIRED: 'request_expired',
  // The provider quoted another request at an overlapping time, which took
  // this pending one's slot; details.reason SLOT_TAKEN.
  REQUEST_AUTO_REJECTED: 'request_auto_rejected',
} as const;

export type JobEventType = (typeof JOB_EVENT_TYPE)[keyof typeof JOB_EVENT_TYPE];

// fixify-server src/constants/item-source.ts ITEM_SOURCE. Who put a part on a job's
// parts list.
export const ITEM_SOURCE = {
  AI: 'ai',
  PROVIDER: 'provider',
} as const;

export type ItemSource = (typeof ITEM_SOURCE)[keyof typeof ITEM_SOURCE];

// fixify-server src/constants/errors.ts ConflictError, InvalidTransitionError. The 409 codes a job
// action can meet: another write got there first, the move isn't allowed
// from the state the server holds, or a proposed time overlaps a booking
// (booking and changing a pending job's time only; needs the server change).
export const CONFLICT_CODE = {
  CONFLICT: 'CONFLICT',
  INVALID_TRANSITION: 'INVALID_TRANSITION',
  // Accepting a quote, or sending a first one, after the requested start.
  REQUESTED_START_PASSED: 'REQUESTED_START_PASSED',
  // Booking, changing a pending job's time or sending a first quote: the
  // provider's booked visit or another quote holds an overlapping time.
  SLOT_HELD: 'SLOT_HELD',
  // Booking or changing a pending job's time: the customer's own booking
  // (with any provider) overlaps; error.details.requestId names it.
  CUSTOMER_TIME_CONFLICT: 'CUSTOMER_TIME_CONFLICT',
  // Cancelling a booked job, or proposing a new time for its visit, inside
  // the cancel window (error.details.closesAt, reopensAt).
  CANCEL_WINDOW_CLOSED: 'CANCEL_WINDOW_CLOSED',
} as const;

// A 400 the client words itself (fixify-server src/constants/errors.ts).
export const VALIDATION_CODE = {
  // A quote on a return visit that isn't 0 or below the original's price
  // (error.details.cap).
  RETURN_VISIT_PRICE: 'RETURN_VISIT_PRICE',
} as const;

// fixify-server src/constants/cancel-reason.ts CANCEL_REASON and
// CANCEL_REASONS_BY_ROLE. Why a job was cancelled; each side picks from its
// own list, and other needs a note.
export const CANCEL_REASON = {
  CHANGED_PLANS: 'changed_plans',
  FOUND_SOMEONE_ELSE: 'found_someone_else',
  PROVIDER_NO_SHOW: 'provider_no_show',
  CANNOT_MAKE_IT: 'cannot_make_it',
  CUSTOMER_NO_SHOW: 'customer_no_show',
  JOB_NOT_SUITABLE: 'job_not_suitable',
  OTHER: 'other',
} as const;

export type CancelReason = (typeof CANCEL_REASON)[keyof typeof CANCEL_REASON];

export const CANCEL_REASONS_BY_ROLE: Record<RequestActorRole, readonly CancelReason[]> = {
  [REQUEST_ACTOR_ROLE.CUSTOMER]: [
    CANCEL_REASON.CHANGED_PLANS,
    CANCEL_REASON.FOUND_SOMEONE_ELSE,
    CANCEL_REASON.PROVIDER_NO_SHOW,
    CANCEL_REASON.OTHER,
  ],
  [REQUEST_ACTOR_ROLE.PROVIDER]: [
    CANCEL_REASON.CANNOT_MAKE_IT,
    CANCEL_REASON.CUSTOMER_NO_SHOW,
    CANCEL_REASON.JOB_NOT_SUITABLE,
    CANCEL_REASON.OTHER,
  ],
};

// fixify-server src/constants/reject-reason.ts REJECT_REASON. Why a provider
// declined a return visit (a normal request is declined with none); other
// needs a note.
export const REJECT_REASON = {
  NOT_RELATED_TO_MY_WORK: 'not_related_to_my_work',
  CANNOT_COME: 'cannot_come',
  OTHER: 'other',
} as const;

export type RejectReason = (typeof REJECT_REASON)[keyof typeof REJECT_REASON];

// fixify-server src/constants/booking.ts AUTO_REJECT_REASON. A request's
// rejectReason: the provider's quote on another request took its time.
export const AUTO_REJECT_REASON = {
  SLOT_TAKEN: 'SLOT_TAKEN',
} as const;

export type AutoRejectReason = (typeof AUTO_REJECT_REASON)[keyof typeof AUTO_REJECT_REASON];

// fixify-server src/constants/photo-kind.ts. What a provider's job photo shows.
export const PHOTO_KIND = {
  BEFORE: 'before',
  AFTER: 'after',
  EXTRA: 'extra',
} as const;

export type PhotoKind = (typeof PHOTO_KIND)[keyof typeof PHOTO_KIND];

// Whether a value the server sent is in one of the vocabularies above. One
// that isn't is a bug to surface, never a value to render.
export function isEnumValue<T extends string>(
  vocabulary: Readonly<Record<string, T>>,
  value: unknown,
): value is T {
  return (Object.values(vocabulary) as unknown[]).includes(value);
}
