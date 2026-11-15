import type { IntakeDiagnosis, IntakeMessage } from '@/api/intake';
import { apiRequest, authorizedImageSource } from '@/lib/apiClient';
import type {
  AiStatus,
  ItemSource,
  PhotoKind,
  PriceStatus,
  RequestActorRole,
  RequestStatus,
  ServiceType,
  VisitStatus,
} from '@/lib/enums';

// Where, beyond the address, on either booking: fixify-server
// src/routes/requests.schema.ts:52-100 (bookingBase, pinTogether). The map
// pin is both coordinates or neither, each inside constants/booking.ts
// PIN_BOUNDS (lib/geo LEBANON_BOUNDS) with at most 6 decimals; directions
// for the provider are 1–300 characters, trimmed, left out when blank.
export type BookingWhere = (
  { latitude: number; longitude: number } | { latitude?: never; longitude?: never }
) & { addressDetails?: string };

// POST /requests from a search: fixify-server src/routes/requests.schema.ts:49-109
// (bookingBase plus fromSearchSchema). requestedStart is a wall-clock time sent
// exactly as the server returned it (:9-11); serviceType defaults to null and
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
};

// POST /requests from an intake session: src/routes/requests.schema.ts
// (bookingBase and fromSessionSchema, strict). The server derives the
// description, service type and duration from the session, so sending any of
// them is a 400.
export type CreateSessionRequestBody = BookingWhere & {
  intakeSessionId: string;
  providerId: string;
  categoryId: number;
  addressText: string;
  requestedStart: string;
  isUrgent: boolean;
};

// A request as the server stores it: fixify-server src/models-db/requests.ts:20-51.
// Prices are decimal strings; times are wall-clock. The map pin is numbers,
// both or neither, null on requests booked without one (and all before M0).
export interface ServiceRequest {
  id: string;
  customerId: string;
  providerId: string;
  providerPhone: string;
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
}

// fixify-server src/controllers/requests.ts:26-44.
export interface CreateRequestResponse {
  request: ServiceRequest;
}

// POST /requests — authenticated. Refusals (src/libraries/requests.ts:104-138):
// 400 VALIDATION_FAILED for booking yourself, a start not in the future or a
// trade the provider doesn't offer; 404 for an unknown provider; 409 when
// the provider isn't accepting. Booking reserves nothing, and an identical
// request is not refused. From a session (src/libraries/requests.ts:184-204):
// 404 for a session not the customer's, 409 SESSION_ALREADY_BOOKED, 400
// SESSION_HAS_NO_TEXT.
export function createRequest(
  body: CreateRequestBody | CreateSessionRequestBody,
): Promise<CreateRequestResponse> {
  return apiRequest<CreateRequestResponse>('/requests', { method: 'POST', body });
}

// A visit nested in its request: fixify-server src/controllers/requests.ts:46-64
// (toVisitView). Times are wall-clock; proposedBy is the proposer's role.
export interface RequestVisit {
  id: string;
  status: VisitStatus;
  scheduledStart: string;
  scheduledEnd: string;
  actualStart: string | null;
  proposedStart: string | null;
  proposedBy: RequestActorRole | null;
}

// What a read adds for the viewer: the trade's name and the other party's
// full name (src/models-db/requests.ts:105-113).
export interface RequestNames {
  categoryName: string;
  otherPartyName: string;
}

// One row of GET /requests (src/controllers/requests.ts:85-101): nextVisit is
// the earliest visit not yet done or cancelled (src/libraries/requests.ts:451-470).
export interface ListedRequest extends ServiceRequest, RequestNames {
  nextVisit: RequestVisit | null;
}

// fixify-server src/controllers/requests.ts:85-101. Newest first
// (src/models-db/requests.ts:402,414).
export interface ListRequestsResponse {
  requests: ListedRequest[];
}

// GET /requests/:id: src/controllers/requests.ts:66-83,220-233. Visits in start
// order (src/models-db/visits.ts:65). revisionReason is the provider's reason
// while a revised quote waits on the customer (in progress, proposed, a
// revised price), null otherwise (src/libraries/requests.ts:300-321). Only this
// read has it: never the list or an action's response. items is the job's parts
// list for either party, empty when there are none (:323-324).
export interface RequestDetails extends ServiceRequest, RequestNames {
  visits: RequestVisit[];
  hasReview: boolean;
  revisionReason: string | null;
  items: RequestItem[];
}

// fixify-server src/controllers/requests.ts:216-226.
export interface RequestDetailsResponse {
  request: RequestDetails;
}

// Accept, decline and cancel answer with the bare request, no names or visits
// (src/controllers/requests.ts:115-125,178-188,204-214).
export interface RequestActionResponse {
  request: ServiceRequest;
}

// GET /requests?role= — authenticated. role is the only filter, and the
// server rejects any other (src/routes/requests.schema.ts:98-103).
export function listRequests(role: RequestActorRole): Promise<ListRequestsResponse> {
  return apiRequest<ListRequestsResponse>(`/requests?role=${role}`);
}

// GET /requests/:id — authenticated, readable by either party; 404 otherwise.
export function getRequest(id: string): Promise<RequestDetailsResponse> {
  return apiRequest<RequestDetailsResponse>(`/requests/${encodeURIComponent(id)}`);
}

// One event on a job, as either party sees it (fixify-server
// src/libraries/event-entries.ts:94-120). `type` is a string, not
// JobEventType: new types arrive without the client changing. `actor` is a
// role, null once the acting account is deleted; `details` holds only the
// fields whitelisted for the type (event-entries.ts:35-58), null when none.
// Also the shape of a notification (src/libraries/notifications.ts:410-415).
export interface EventEntry {
  id: string;
  type: string;
  at: string;
  actor: RequestActorRole | null;
  details: Record<string, string | number | boolean> | null;
}

// src/controllers/requests.ts:358-368.
export interface RequestTimelineResponse {
  timeline: EventEntry[];
}

// GET /requests/:id/timeline — either party; oldest first, every event, no
// paging (src/models-db/job-events.ts:236-251). 404 for no such request, 403
// for someone not on it.
export function getRequestTimeline(id: string): Promise<RequestTimelineResponse> {
  return apiRequest<RequestTimelineResponse>(`/requests/${encodeURIComponent(id)}/timeline`);
}

// POST /requests/:id/quote/accept — customer only. Answers a proposed quote
// while pending (and creates the first visit) or a revised one while in
// progress (src/libraries/quote-rules.ts:11-41). 409 CONFLICT when the slot
// overlaps another booking (src/libraries/visits.ts:45-46,72), the requested
// start has passed (src/libraries/quotes.ts:253-256) or another action got
// there first (:81,102); 409 INVALID_TRANSITION for a move the state doesn't
// allow (src/libraries/quote-rules.ts:52-58).
export function acceptQuote(id: string): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/quote/accept`, {
    method: 'POST',
  });
}

// POST /requests/:id/quote/decline — customer only. Declining a revised quote
// keeps the agreed price (src/libraries/quotes.ts:163-208).
export function declineQuote(id: string): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/quote/decline`, {
    method: 'POST',
  });
}

// POST /requests/:id/requested-start: fixify-server src/routes/requests.schema.ts:182-189.
// requestedStart is a slot's start sent exactly as the server returned it.
export interface ChangeRequestedStartBody {
  requestedStart: string;
}

// POST /requests/:id/requested-start — customer only, while pending; the quote
// stands and nothing is reserved (src/libraries/requests.ts:776-825). The same
// time is a no-op. 400 for a time not in the future or outside the provider's
// working hours; 409 CONFLICT once the job isn't pending or another action got
// there first. Answers with the bare request (src/controllers/requests.ts:190-205).
export function changeRequestedStart(
  id: string,
  body: ChangeRequestedStartBody,
): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/requested-start`, {
    method: 'POST',
    body,
  });
}

// POST /requests/:id/quote: fixify-server src/routes/requests.schema.ts:112-122.
// price is the text the provider typed, checked by lib/price's
// quotePriceProblem and never parsed. reason, trimmed and 1–500 characters,
// is required for a revised quote mid-job and a 400 on a first quote (:120-121).
export interface ProposeQuoteBody {
  price: string;
  reason?: string;
}

// POST /requests/:id/quote — the assigned provider; a first quote while pending
// with no quote or a declined one (src/libraries/quote-rules.ts:16-25), or a
// revised one while in progress with an agreed price (:36-40). 409
// INVALID_TRANSITION for any other state, 409 CONFLICT when another action got
// there first (src/libraries/quotes.ts:80-82). Answers with the bare request
// (src/controllers/requests.ts:169-182), without the revision's reason.
export function proposeQuote(id: string, body: ProposeQuoteBody): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/quote`, {
    method: 'POST',
    body,
  });
}

// POST /requests/:id/cancel — the customer may cancel while pending,
// scheduled or in progress, the provider while scheduled or in progress
// (src/libraries/request-state-machine.ts:13-39).
export function cancelRequest(id: string): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
  });
}

// One line of a job's parts list: fixify-server src/models-db/request-items.ts:6-14.
// estimatedUnitPrice is a decimal string.
export interface RequestItem {
  id: string;
  name: string;
  quantity: number;
  unit: string | null;
  estimatedUnitPrice: string | null;
  source: ItemSource;
}

// What the assigned provider sees of the customer's problem: fixify-server
// src/libraries/requests.ts:311-319, sent by src/controllers/requests.ts:298-318.
// request is the bare request (no names, no visits; GET /requests/:id has
// those). A request booked from search has no session: aiStatus and diagnosis
// are null and messages empty. isLate marks a diagnosis that arrived after
// booking (:359-361). Messages include the AI's; photo urls are served to the
// assigned provider too (src/libraries/intake.ts:238-252).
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

// GET /requests/:id/issue-card — the assigned provider only; 403 for the
// customer (src/libraries/requests.ts:326-338), 404 for anyone else.
export function getIssueCard(id: string): Promise<IssueCardResponse> {
  return apiRequest<IssueCardResponse>(`/requests/${encodeURIComponent(id)}/issue-card`);
}

// POST /requests/:id/reject — the provider, while pending only
// (src/libraries/request-state-machine.ts:13-39); 409 INVALID_TRANSITION
// otherwise. Answers with the bare request (src/controllers/requests.ts:103-113).
export function rejectRequest(id: string): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
  });
}

// POST /requests/:id/start — the provider, while scheduled
// (src/libraries/request-state-machine.ts:22-23): the job and its next
// scheduled visit go in progress. 409 CONFLICT when no visit is scheduled
// (src/libraries/requests.ts:639-673), 409 INVALID_TRANSITION from any other
// state. Answers with the bare request (src/controllers/requests.ts:133-143).
export function startRequest(id: string): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/start`, {
    method: 'POST',
  });
}

// POST /requests/:id/complete — the provider, while in progress (:29-30).
// 409 CONFLICT while a revised quote waits on the customer, unless exactly one
// visit is in progress, or while a follow-up visit is still scheduled
// (src/libraries/requests.ts:675-721). Unlocks the customer's review. Answers
// with the bare request (src/controllers/requests.ts:145-155).
export function completeRequest(id: string): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/complete`, {
    method: 'POST',
  });
}

// POST /requests/:id/mark-paid — the provider, once the job is completed, and
// only once: the cash was received. 409 CONFLICT before completion or when
// already paid (src/libraries/requests.ts:727-770). Answers with the bare
// request (src/controllers/requests.ts:157-167).
export function markRequestPaid(id: string): Promise<RequestActionResponse> {
  return apiRequest<RequestActionResponse>(`/requests/${encodeURIComponent(id)}/mark-paid`, {
    method: 'POST',
  });
}

// POST /requests/:id/visits: src/routes/requests.schema.ts:194-197. start is a
// slot's start sent exactly as the server returned it; 15–1440 minutes.
export interface AddFollowUpVisitBody {
  start: string;
  durationMinutes: number;
}

// src/controllers/requests.ts:73-89,343-356, with 201: no revisionReason.
export interface AddFollowUpVisitResponse {
  request: Omit<RequestDetails, 'revisionReason'>;
}

// POST /requests/:id/visits — the assigned provider, while in progress with one
// visit running and no other open (src/libraries/visit-rules.ts:112-135): that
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

// POST /requests/:id/visits/:visitId/reschedule: src/routes/requests.schema.ts:221-226.
// start is a slot's start sent exactly as the server returned it; the visit
// keeps its length.
export interface ProposeVisitTimeBody {
  start: string;
}

// The four reschedule actions: src/controllers/requests.ts:72-89,236-290
// (toRequestDetailsView): the request with names, visits and hasReview, but
// no revisionReason or items.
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
// progress (src/libraries/visit-rules.ts:29-75). 400 for a start not in the
// future, or a customer's outside the provider's working hours
// (src/libraries/visits.ts:99-121); 409 CONFLICT while another proposal is
// open or another action got there first; 409 INVALID_TRANSITION from any
// other state.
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
// action first (src/libraries/visit-rules.ts:76-100, visits.ts:150-205).
export function acceptVisitTime(id: string, visitId: string): Promise<VisitTimeResponse> {
  return apiRequest<VisitTimeResponse>(visitTimePath(id, visitId, 'accept'), { method: 'POST' });
}

// The other party only; the visit stays where it was. 409 CONFLICT with no
// open proposal (src/libraries/visits.ts:207-250).
export function declineVisitTime(id: string, visitId: string): Promise<VisitTimeResponse> {
  return apiRequest<VisitTimeResponse>(visitTimePath(id, visitId, 'decline'), { method: 'POST' });
}

// The proposer only (403 for the other party), as decline otherwise.
export function withdrawVisitTime(id: string, visitId: string): Promise<VisitTimeResponse> {
  return apiRequest<VisitTimeResponse>(visitTimePath(id, visitId, 'withdraw'), {
    method: 'POST',
  });
}

// PUT /requests/:id/items: src/routes/requests.schema.ts:127-156. Up to 50.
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
// scheduled or in progress (src/libraries/requests.ts:395-424). The whole list:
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

// POST /requests/:id/review: src/routes/requests.schema.ts:159-162. rating is
// a whole number 1–5; comment is trimmed, 1–1000 characters, or null.
export interface CreateReviewBody {
  rating: number;
  comment: string | null;
}

// src/models-db/reviews.ts:6-12.
export interface Review {
  id: string;
  requestId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

// src/controllers/requests.ts:290-302, with 201.
export interface CreateReviewResponse {
  review: Review;
}

// POST /requests/:id/review — the customer only, 403 for the provider
// (src/libraries/reviews.ts:31-33). The database allows one review per
// completed request: 409 CONFLICT before completion or once reviewed
// (src/models-db/reviews.ts:66-73).
export function createReview(id: string, body: CreateReviewBody): Promise<CreateReviewResponse> {
  return apiRequest<CreateReviewResponse>(`/requests/${encodeURIComponent(id)}/review`, {
    method: 'POST',
    body,
  });
}

// Up to five photos on a slow connection take longer than the default timeout.
const PHOTO_UPLOAD_TIMEOUT_MS = 60_000;

// One of the provider's job photos: src/controllers/requests.ts:372-379. url
// is the photo's own path, read with the token (requestPhotoSource);
// createdAt is wall-clock.
export interface RequestPhoto {
  id: string;
  kind: PhotoKind;
  url: string;
  createdAt: string;
}

// src/controllers/requests.ts:394-396 (201) and :409-411 (200).
export interface RequestPhotosResponse {
  photos: RequestPhoto[];
}

// GET /requests/:id/photos — either party (src/controllers/requests.ts:399-412).
export function listRequestPhotos(id: string): Promise<RequestPhotosResponse> {
  return apiRequest<RequestPhotosResponse>(`/requests/${encodeURIComponent(id)}/photos`);
}

// POST /requests/:id/photos — the assigned provider, as multipart: kind
// (src/routes/requests.schema.ts:202-205) and 1–5 JPEG or PNG
// "photos", 5 MB each (src/middlewares/upload.ts:6-7,15-16). Only while
// scheduled, in progress or completed (src/libraries/request-photos.ts:38-42),
// 409 otherwise; 400 past 30 photos on the job (:34,77-80).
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
// (src/controllers/requests.ts:414-). An image source for a photo's url,
// carrying the token.
export function requestPhotoSource(url: string): { uri: string; headers: Record<string, string> } {
  return authorizedImageSource(url);
}
