import type { IntakeDiagnosis, IntakeMessage } from '@/api/intake';
import { ApiError, apiRequest, authorizedImageSource } from '@/lib/apiClient';
import { CONFLICT_CODE } from '@/lib/enums';
import type {
  AutoRejectReason,
  AiStatus,
  CancelReason,
  ItemSource,
  PhotoKind,
  PriceStatus,
  RejectReason,
  RequestActorRole,
  RequestStatus,
  ServiceType,
  VisitStatus,
} from '@/lib/enums';

// Where, beyond the address, on either booking: fixify-server
// src/routes/requests.schema.ts bookingBase and pinTogether. The map pin is
// both coordinates or neither, each inside constants/booking.ts PIN_BOUNDS
// (lib/geo LEBANON_BOUNDS) with at most 6 decimals; directions for the
// provider are 1–300 characters, trimmed, left out when blank.
export type BookingWhere = (
  { latitude: number; longitude: number } | { latitude?: never; longitude?: never }
) & { addressDetails?: string };

// POST /requests from a search: fixify-server src/routes/requests.schema.ts
// fromSearchSchema (bookingBase plus the search fields). requestedStart is a
// wall-clock time sent exactly as the server returned it (LOCAL_DATETIME); serviceType defaults to null and
// is left out. Description 1–2000 and address 1–300, both trimmed; the
// duration 15–1440 minutes.
export type CreateRequestBody = BookingWhere & {
  providerId: string;
  categoryId: number;
  description: string;
  addressText: string;
  requestedStart: string;
  estimatedDurationMinutes: number;
  isUrgent: boolean;
  // Asks to link to the return match (default false); see getReturnMatch.
  isReturnVisit?: boolean;
};

// POST /requests from an intake session: src/routes/requests.schema.ts
// fromSessionSchema (bookingBase plus the session id, strict). The server derives the
// description, service type and duration from the session, so sending any of
// them is a 400.
export type CreateSessionRequestBody = BookingWhere & {
  intakeSessionId: string;
  providerId: string;
  categoryId: number;
  addressText: string;
  requestedStart: string;
  isUrgent: boolean;
  isReturnVisit?: boolean;
};

// A request as the server stores it: fixify-server src/models-db/requests.ts Request.
// Prices are decimal strings; times are wall-clock. The map pin is numbers,
// both or neither, null on requests booked without one (and all from before
// the pin existed). No phone: that comes with the reads (RequestNames).
export interface ServiceRequest {
  id: string;
  customerId: string;
  providerId: string;
  categoryId: number;
  intakeSessionId: string | null;
  serviceType: ServiceType | null;
  description: string;
  addressText: string;
  latitude: number | null;
  longitude: number | null;
  addressDetails: string | null;
  requestedStart: string | null;
  estimatedDurationMinutes: number | null;
  isUrgent: boolean;
  status: RequestStatus;
  price: string | null;
  revisedPrice: string | null;
  priceStatus: PriceStatus;
  paidAt: string | null;
  createdAt: string;
  respondedAt: string | null;
  completedAt: string | null;
  // SLOT_TAKEN when the provider's quote on another request at an overlapping
  // time rejected this one (its request_auto_rejected event); null otherwise.
  rejectReason: AutoRejectReason | null;
  // The completed job this return visit is for; null on a normal request.
  returnOfRequestId: string | null;
}

// The job a return visit is for, or a possible one before booking: the
// customer's job with that provider in that trade, completed under 24 h ago.
// price is that job's final price, the return visit's cap (fixify-server
// src/libraries/request-booking.ts findReturnMatch, request-reads.ts).
export interface ReturnOf {
  requestId: string;
  price: string;
  completedAt: string;
}

// fixify-server src/controllers/requests.ts getReturnMatchHandler.
export interface ReturnMatchResponse {
  match: ReturnOf | null;
}

// GET /requests/return-match — the caller as customer. The most recent such
// job with no pending, scheduled or in-progress return visit to it; null when
// none. The server checks again at booking: isReturnVisit then links only if
// the match still holds, else the request is created normal, with no error.
export function getReturnMatch(
  providerId: string,
  categoryId: number,
): Promise<ReturnMatchResponse> {
  const query = `providerId=${encodeURIComponent(providerId)}&categoryId=${categoryId}`;
  return apiRequest<ReturnMatchResponse>(`/requests/return-match?${query}`);
}

// The customer's own booking a CUSTOMER_TIME_CONFLICT names
// (error.details.requestId; never sent to the provider); null for any other error.
export function conflictingRequestId(err: unknown): string | null {
  return err instanceof ApiError && err.code === CONFLICT_CODE.CUSTOMER_TIME_CONFLICT
    ? (err.details?.requestId ?? null)
    : null;
}

// fixify-server src/controllers/requests.ts createRequestHandler.
export interface CreateRequestResponse {
  request: ServiceRequest;
}

// POST /requests — authenticated. Refusals (src/libraries/request-booking.ts
// assertBookable): 400 VALIDATION_FAILED for booking yourself, a start not in
// the future or a trade the provider doesn't offer; 404 for an unknown
// provider; 409 when the provider isn't accepting. Booking holds no slot (a
// quote does), but the time is checked (slot-reservation.ts
// assertRequestTimeFree): 409 CUSTOMER_TIME_CONFLICT for the customer's own
// booking at an overlapping time with any provider (error.details.requestId),
// then 409 SLOT_HELD for the provider's open visit or quote out. From a
// session (request-booking.ts
// createRequestFromSession): 404 for a session not the customer's, 409
// SESSION_ALREADY_BOOKED, 400 SESSION_HAS_NO_TEXT.
export function createRequest(
  body: CreateRequestBody | CreateSessionRequestBody,
): Promise<CreateRequestResponse> {
  return apiRequest<CreateRequestResponse>('/requests', { method: 'POST', body });
}

// A visit nested in its request: fixify-server src/controllers/requests.ts
// toVisitView. Times are wall-clock; proposedBy is the proposer's role.
export interface RequestVisit {
  id: string;
  status: VisitStatus;
  scheduledStart: string;
  scheduledEnd: string;
  actualStart: string | null;
  proposedStart: string | null;
  proposedBy: RequestActorRole | null;
}

// What a read adds for the viewer: the trade's name, and the other party's
// full name and phone, so either side can call the other
// (src/models-db/requests.ts RequestNames). Action responses carry none of it.
export interface RequestNames {
  categoryName: string;
  otherPartyName: string;
  otherPartyPhone: string;
}

// One row of GET /requests (src/controllers/requests.ts listRequestsHandler):
// nextVisit is the earliest visit not yet done or cancelled
// (src/libraries/request-reads.ts attachNextVisits).
export interface ListedRequest extends ServiceRequest, RequestNames {
  nextVisit: RequestVisit | null;
  cancelWindow: CancelWindow | null;
  returnOf: ReturnOf | null;
}

// A scheduled job's cancel window, on its earliest open visit: closed from
// closesAt (3 h before the start) until reopensAt (that visit's scheduled
// end); null on any other job. Wall-clock, compared with the clock only
// (fixify-server src/libraries/cancel-rules.ts; GET /requests and
// GET /requests/:id, never an action's response).
export interface CancelWindow {
  closesAt: string;
  reopensAt: string;
}

// fixify-server src/controllers/requests.ts listRequestsHandler. Newest first
// (src/models-db/requests.ts listRequestsForCustomer, listRequestsForProvider).
export interface ListRequestsResponse {
  requests: ListedRequest[];
}

// GET /requests/:id: src/controllers/requests.ts getRequestHandler and
// toRequestDetailsView. Visits in start order (src/models-db/visits.ts
// findVisitsForRequest). revisionReason is the provider's reason while a
// revised quote waits on the customer (in progress, proposed, a revised
// price), null otherwise (src/libraries/request-reads.ts
// getRequestDetailsForActor). Only this read has it: never the list or an
// action's response. items is the job's parts list for either party, empty
// when there are none (the same function).
export interface RequestDetails extends ServiceRequest, RequestNames {
  visits: RequestVisit[];
  cancelWindow: CancelWindow | null;
  returnOf: ReturnOf | null;
  hasReview: boolean;
  revisionReason: string | null;
  items: RequestItem[];
}

// fixify-server src/controllers/requests.ts getRequestHandler.
export interface RequestDetailsResponse {
  request: RequestDetails;
}

// Accept, decline and cancel answer with the bare request, no names or visits
// (src/controllers/requests.ts acceptQuoteHandler, declineQuoteHandler,
// cancelRequestHandler).
export interface RequestActionResponse {
  request: ServiceRequest;
}

// GET /requests?role= — authenticated. role is the only filter, and the
// server rejects any other (src/routes/requests.schema.ts listRequestsQuerySchema).
export function listRequests(role: RequestActorRole): Promise<ListRequestsResponse> {
  return apiRequest<ListRequestsResponse>(`/requests?role=${role}`);
}

// GET /requests/:id — authenticated, readable by either party; 404 for no such
// request, 403 for someone not on it (src/libraries/request-access.ts
// loadRequestForActor).
export function getRequest(id: string): Promise<RequestDetailsResponse> {
  return apiRequest<RequestDetailsResponse>(`/requests/${encodeURIComponent(id)}`);
}

// One event on a job, as either party sees it (fixify-server
// src/libraries/event-entries.ts EventEntry, toEventEntry). `type` is a
// string, not JobEventType: new types arrive without the client changing.
// `actor` is a role, null once the acting account is deleted; `details` holds
// only the fields whitelisted for the type (event-entries.ts PUBLIC_DETAILS),
// null when none. Also the shape of a notification
// (src/libraries/notifications.ts Notification).
export interface EventEntry {
  id: string;
  type: string;
  at: string;
  actor: RequestActorRole | null;
  details: Record<string, string | number | boolean> | null;
}

// src/controllers/requests.ts getRequestTimelineHandler.
export interface RequestTimelineResponse {
  timeline: EventEntry[];
}

// GET /requests/:id/timeline — either party; oldest first, every event, no
// paging (src/models-db/job-events.ts listEventsForRequest). 404 for no such request, 403
// for someone not on it.
export function getRequestTimeline(id: string): Promise<RequestTimelineResponse> {
  return apiRequest<RequestTimelineResponse>(`/requests/${encodeURIComponent(id)}/timeline`);
}

// POST /requests/:id/quote/accept — customer only. Answers a proposed quote
// while pending (and creates the first visit) or a revised one while in
// progress (src/libraries/quote-rules.ts QUOTE_RULES). 409 CONFLICT when the
// slot overlaps another booking (src/libraries/slot-reservation.ts
// reserveSlot), the requested start has passed (src/libraries/quotes.ts
// acceptQuote) or another action got there first (quotes.ts applyQuoteState,
// applyRevision); 409 INVALID_TRANSITION for a move the state doesn't allow
// (quote-rules.ts assertQuoteMove).
export function acceptQuote(id: string): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/quote/accept`, {
    method: 'POST',
  });
}

// POST /requests/:id/quote/decline — customer only. Declining a revised quote
// keeps the agreed price (src/libraries/quotes.ts declineQuote).
export function declineQuote(id: string): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/quote/decline`, {
    method: 'POST',
  });
}

// POST /requests/:id/requested-start: fixify-server src/routes/requests.schema.ts
// changeRequestedStartSchema. requestedStart is a slot's start sent exactly as
// the server returned it.
export interface ChangeRequestedStartBody {
  requestedStart: string;
}

// POST /requests/:id/requested-start — customer only, while pending; a
// proposed quote is withdrawn (priceStatus none, price null) and the provider
// quotes again (src/libraries/requests.ts changeRequestedStart). The same time
// is a no-op. 400 for a time not in the future or outside the provider's
// working hours; 409 CUSTOMER_TIME_CONFLICT or SLOT_HELD as on POST /requests,
// this request excluded; 409 CONFLICT once the
// job isn't pending or another action got there first. Answers with the bare
// request (src/controllers/requests.ts changeRequestedStartHandler).
export function changeRequestedStart(
  id: string,
  body: ChangeRequestedStartBody,
): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/requested-start`, {
    method: 'POST',
    body,
  });
}

// POST /requests/:id/quote: fixify-server src/routes/requests.schema.ts
// proposeQuoteSchema. price is the text the provider typed, checked by
// lib/price's quotePriceProblem and never parsed. reason, trimmed and 1–500
// characters, is required for a revised quote mid-job and a 400 on a first
// quote (src/libraries/quotes.ts proposeQuote).
export interface ProposeQuoteBody {
  price: string;
  reason?: string;
}

// POST /requests/:id/quote — the assigned provider; a first quote while pending
// with no quote or a declined one, or a revised one while in progress with an
// agreed price (src/libraries/quote-rules.ts QUOTE_RULES). 409
// INVALID_TRANSITION for any other state, 409 CONFLICT when another action got
// there first (src/libraries/quotes.ts applyQuoteState). Answers with the bare
// request (src/controllers/requests.ts proposeQuoteHandler), without the
// revision's reason.
export function proposeQuote(id: string, body: ProposeQuoteBody): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/quote`, {
    method: 'POST',
    body,
  });
}

// The cancel body: fixify-server src/routes/requests.schema.ts
// cancelRequestSchema (strict). reason is from the caller's role list
// (CANCEL_REASONS_BY_ROLE, else 400); note is trimmed, 1–300 characters,
// required with other, left out when blank.
export interface CancelRequestBody {
  reason: CancelReason;
  note?: string;
}

// POST /requests/:id/cancel — the customer may cancel while pending,
// scheduled or in progress, the provider while scheduled or in progress
// (src/libraries/request-state-machine.ts TRANSITION_ACTORS). Inside a
// scheduled job's cancel window only other with a note goes through (a late
// cancel); any other reason is 409 CANCEL_WINDOW_CLOSED
// (src/libraries/cancel-rules.ts).
export function cancelRequest(id: string, body: CancelRequestBody): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    body,
  });
}

// One line of a job's parts list: fixify-server src/models-db/request-items.ts RequestItem.
// estimatedUnitPrice is a decimal string.
export interface RequestItem {
  id: string;
  name: string;
  quantity: number;
  unit: string | null;
  estimatedUnitPrice: string | null;
  source: ItemSource;
}

// The customer's problem as either party reads it: fixify-server
// src/libraries/request-reads.ts IssueCard and getIssueCard, sent by
// src/controllers/requests.ts getIssueCardHandler. request is the bare request
// (no names, no visits; GET /requests/:id has those). A request booked from
// search has no session: aiStatus and diagnosis are null and messages empty.
// isLate marks a diagnosis that arrived after booking. Messages include the
// AI's; photo urls are served to the assigned provider too
// (src/libraries/intake.ts getIntakePhotoPath).
export interface IssueCard {
  request: ServiceRequest;
  aiStatus: AiStatus | null;
  diagnosis: IntakeDiagnosis | null;
  isLate: boolean;
  messages: IntakeMessage[];
  items: RequestItem[];
}

export interface IssueCardResponse {
  issueCard: IssueCard;
}

// GET /requests/:id/issue-card — either party; 404 for no such request, 403 for
// someone not on it (src/libraries/request-access.ts loadRequestForActor).
export function getIssueCard(id: string): Promise<IssueCardResponse> {
  return apiRequest<IssueCardResponse>(`/requests/${encodeURIComponent(id)}/issue-card`);
}

// The reject body: fixify-server src/routes/requests.schema.ts
// rejectRequestSchema (strict, optional). Required on a return visit, a 400 on
// a normal request (src/libraries/requests.ts rejectRequest); note as for cancel.
export interface RejectRequestBody {
  reason: RejectReason;
  note?: string;
}

// POST /requests/:id/reject — the provider, while pending only
// (src/libraries/request-state-machine.ts TRANSITION_ACTORS); 409
// INVALID_TRANSITION otherwise. A normal request is sent with no body.
// Answers with the bare request (src/controllers/requests.ts rejectRequestHandler).
export function rejectRequest(
  id: string,
  body?: RejectRequestBody,
): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(
    `/requests/${encodeURIComponent(id)}/reject`,
    body === undefined ? { method: 'POST' } : { method: 'POST', body },
  );
}

// POST /requests/:id/start — the provider, while scheduled
// (src/libraries/request-state-machine.ts TRANSITION_ACTORS): the job and its
// next scheduled visit go in progress. 409 CONFLICT when no visit is scheduled
// (src/libraries/requests.ts startNextVisit), 409 INVALID_TRANSITION from any
// other state. Answers with the bare request (src/controllers/requests.ts
// startRequestHandler).
export function startRequest(id: string): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/start`, {
    method: 'POST',
  });
}

// POST /requests/:id/complete — the provider, while in progress
// (request-state-machine.ts TRANSITION_ACTORS). 409 CONFLICT while a revised
// quote waits on the customer, unless exactly one visit is in progress, or
// while a follow-up visit is still scheduled (src/libraries/requests.ts
// completeRequest). Unlocks the customer's review. Answers with the bare
// request (src/controllers/requests.ts completeRequestHandler).
export function completeRequest(id: string): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/complete`, {
    method: 'POST',
  });
}

// POST /requests/:id/mark-paid — the provider, once the job is completed, and
// only once: the cash was received. 409 CONFLICT before completion or when
// already paid (src/libraries/requests.ts markRequestPaid). Answers with the
// bare request (src/controllers/requests.ts markRequestPaidHandler).
export function markRequestPaid(id: string): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/mark-paid`, {
    method: 'POST',
  });
}

// POST /requests/:id/visits: src/routes/requests.schema.ts
// addFollowUpVisitSchema. start is a slot's start sent exactly as the server
// returned it; 15–1440 minutes.
export interface AddFollowUpVisitBody {
  start: string;
  durationMinutes: number;
}

// src/controllers/requests.ts addFollowUpVisitHandler and toRequestDetailsView,
// with 201: no revisionReason or items.
export interface AddFollowUpVisitResponse {
  request: Omit<RequestDetails, 'revisionReason' | 'items'>;
}

// POST /requests/:id/visits — the assigned provider, while in progress with one
// visit running and no other open (src/libraries/visit-rules.ts assertCanAddFollowUp): that
// visit is finished and the new one booked. 400 for a start not in the future;
// 409 CONFLICT when it overlaps another visit or another action got there
// first, 409 INVALID_TRANSITION from any other state.
export function addFollowUpVisit(
  id: string,
  body: AddFollowUpVisitBody,
): Promise<AddFollowUpVisitResponse> {
  return apiRequest<AddFollowUpVisitResponse>(`/requests/${encodeURIComponent(id)}/visits`, {
    method: 'POST',
    body,
  });
}

// POST /requests/:id/visits/:visitId/reschedule: src/routes/requests.schema.ts
// proposeRescheduleSchema. start is a slot's start sent exactly as the server
// returned it; the visit keeps its length.
export interface ProposeVisitTimeBody {
  start: string;
}

// The four reschedule actions: src/controllers/requests.ts
// proposeRescheduleHandler and the three after it, through
// toRequestDetailsView: the request with names, visits and hasReview, but no
// revisionReason or items.
export interface VisitTimeResponse {
  request: Omit<RequestDetails, 'revisionReason' | 'items'>;
}

function visitTimePath(
  id: string,
  visitId: string,
  answer?: 'accept' | 'decline' | 'withdraw',
): string {
  const base = `/requests/${encodeURIComponent(id)}/visits/${encodeURIComponent(visitId)}/reschedule`;
  return answer === undefined ? base : `${base}/${answer}`;
}

// Either party, on a scheduled visit while the job is scheduled or in
// progress (src/libraries/visit-rules.ts assertRescheduleAction). 400 for a
// start not in the future, or a customer's outside the provider's working
// hours (src/libraries/visits.ts proposeReschedule); 409 CUSTOMER_TIME_CONFLICT
// when the customer has another booking at that time (details.requestId only
// to the customer); 409 CONFLICT while another proposal is open or another
// action got there first; 409 INVALID_TRANSITION from any other state.
export function proposeVisitTime(
  id: string,
  visitId: string,
  body: ProposeVisitTimeBody,
): Promise<VisitTimeResponse> {
  return apiRequest<VisitTimeResponse>(visitTimePath(id, visitId), { method: 'POST', body });
}

// The other party only (403 for the proposer). The visit moves, keeping its
// length, under the same overlap check as quote acceptance: 409 CONFLICT for
// an overlap, a proposed time already passed, no open proposal, or another
// action first (src/libraries/visit-rules.ts assertRescheduleAction,
// visits.ts acceptReschedule); 409 CUSTOMER_TIME_CONFLICT as on propose.
export function acceptVisitTime(id: string, visitId: string): Promise<VisitTimeResponse> {
  return apiRequest<VisitTimeResponse>(visitTimePath(id, visitId, 'accept'), { method: 'POST' });
}

// The other party only; the visit stays where it was. 409 CONFLICT with no
// open proposal (src/libraries/visits.ts closeReschedule).
export function declineVisitTime(id: string, visitId: string): Promise<VisitTimeResponse> {
  return apiRequest<VisitTimeResponse>(visitTimePath(id, visitId, 'decline'), { method: 'POST' });
}

// The proposer only (403 for the other party), as decline otherwise.
export function withdrawVisitTime(id: string, visitId: string): Promise<VisitTimeResponse> {
  return apiRequest<VisitTimeResponse>(visitTimePath(id, visitId, 'withdraw'), {
    method: 'POST',
  });
}

// PUT /requests/:id/items: src/routes/requests.schema.ts saveRequestItemsSchema. Up to 50.
// A blank unit or price is null, never "".
export interface SaveRequestItem {
  id?: string;
  name: string;
  quantity: number;
  unit: string | null;
  estimatedUnitPrice: string | null;
}

export interface SaveRequestItemsBody {
  items: SaveRequestItem[];
}

export interface SaveRequestItemsResponse {
  items: RequestItem[];
}

// PUT /requests/:id/items — the assigned provider, while the job is pending,
// scheduled or in progress (src/libraries/request-items.ts saveRequestItems). The whole list:
// an item with an id is kept, one without is added, one left out is removed.
export function saveRequestItems(
  id: string,
  body: SaveRequestItemsBody,
): Promise<SaveRequestItemsResponse> {
  return apiRequest<SaveRequestItemsResponse>(`/requests/${encodeURIComponent(id)}/items`, {
    method: 'PUT',
    body,
  });
}

// POST /requests/:id/review: src/routes/requests.schema.ts createReviewSchema.
// rating is a whole number 1–5; comment is trimmed, 1–1000 characters, or null.
export interface CreateReviewBody {
  rating: number;
  comment: string | null;
}

// src/models-db/reviews.ts Review.
export interface Review {
  id: string;
  requestId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

// src/controllers/requests.ts createReviewHandler, with 201.
export interface CreateReviewResponse {
  review: Review;
}

// POST /requests/:id/review — the customer only, 403 for the provider
// (src/libraries/reviews.ts createReview). The database allows one review per
// completed request: 409 CONFLICT before completion or once reviewed
// (src/models-db/reviews.ts insertReview).
export function createReview(id: string, body: CreateReviewBody): Promise<CreateReviewResponse> {
  return apiRequest<CreateReviewResponse>(`/requests/${encodeURIComponent(id)}/review`, {
    method: 'POST',
    body,
  });
}

// Up to five photos on a slow connection take longer than the default timeout.
const PHOTO_UPLOAD_TIMEOUT_MS = 60_000;

// One of the provider's job photos: src/controllers/requests.ts toRequestPhotoView. url
// is the photo's own path, read with the token (requestPhotoSource);
// createdAt is wall-clock.
export interface RequestPhoto {
  id: string;
  kind: PhotoKind;
  url: string;
  createdAt: string;
}

// src/controllers/requests.ts addRequestPhotosHandler (201) and
// listRequestPhotosHandler (200).
export interface RequestPhotosResponse {
  photos: RequestPhoto[];
}

// GET /requests/:id/photos — either party (src/controllers/requests.ts listRequestPhotosHandler).
export function listRequestPhotos(id: string): Promise<RequestPhotosResponse> {
  return apiRequest<RequestPhotosResponse>(`/requests/${encodeURIComponent(id)}/photos`);
}

// POST /requests/:id/photos — the assigned provider, as multipart: kind
// (src/routes/requests.schema.ts addRequestPhotosSchema) and 1–5 JPEG or PNG
// "photos", 5 MB each (src/middlewares/upload.ts MAX_PHOTOS, MAX_PHOTO_BYTES).
// Only while scheduled, in progress or completed
// (src/libraries/request-photos.ts PHOTOS_ALLOWED), 409 otherwise; 400 past 30
// photos on the job (MAX_PHOTOS_PER_REQUEST).
export function addRequestPhotos(
  id: string,
  kind: PhotoKind,
  photoUris: readonly string[],
): Promise<RequestPhotosResponse> {
  const form = new FormData();
  form.append('kind', kind);
  photoUris.forEach((uri, index) => {
    // React Native sends { uri, name, type } as a file part.
    form.append('photos', { uri, name: `photo-${index + 1}.jpg`, type: 'image/jpeg' });
  });
  return apiRequest<RequestPhotosResponse>(`/requests/${encodeURIComponent(id)}/photos`, {
    method: 'POST',
    body: form,
    timeoutMs: PHOTO_UPLOAD_TIMEOUT_MS,
  });
}

// GET /requests/:id/photos/:photoId — the image, for either party
// (src/controllers/requests.ts getRequestPhotoHandler). An image source for a photo's url,
// carrying the token.
export function requestPhotoSource(url: string): { uri: string; headers: Record<string, string> } {
  return authorizedImageSource(url);
}
