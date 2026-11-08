import { apiRequest } from '@/lib/apiClient';
import type { ProviderSort } from '@/lib/enums';

// Query for GET /providers. Mirrors listProvidersQuerySchema in fixify-server
// src/routes/providers.schema.ts:18-31: area is one of GET /districts (an
// unknown one is a 400), durationMinutes defaults to 60 (:11-16), sort to
// rating.
export interface ListProvidersQuery {
  categoryId: number;
  area?: string;
  durationMinutes?: number;
  sort?: ProviderSort;
}

// fixify-server src/models-db/providers.ts:6-13. avatarUrl is always null
// today: no route sets it.
export interface ProviderSummary {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  area: string | null;
  yearsExperience: number | null;
  isAccepting: boolean;
}

// fixify-server src/models-db/reviews.ts:14-17. average is null with no
// reviews (src/libraries/providers.ts:38).
export interface RatingSummary {
  average: number | null;
  count: number;
}

// One search result, shaped at fixify-server src/controllers/providers.ts:27-34
// from ProviderMatch (src/libraries/providers.ts:45-51). baseRate is the "from"
// price for the searched trade; earliestSlot is a wall-clock time, null when
// fully booked over the next 7 days.
export interface ProviderSearchResult extends ProviderSummary {
  baseRate: string | null;
  rating: RatingSummary;
  earliestSlot: string | null;
}

// fixify-server src/controllers/providers.ts:35.
export interface ListProvidersResponse {
  providers: ProviderSearchResult[];
}

// GET /providers — authenticated. Accepting providers in the trade (and
// district), in the order sort asks for.
export function listProviders(query: ListProvidersQuery): Promise<ListProvidersResponse> {
  const params: [string, string | number | undefined][] = [
    ['categoryId', query.categoryId],
    ['area', query.area],
    ['durationMinutes', query.durationMinutes],
    ['sort', query.sort],
  ];
  const search = params
    .filter((param): param is [string, string | number] => param[1] !== undefined)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  return apiRequest<ListProvidersResponse>(`/providers?${search}`);
}

// A trade the provider offers, with their "from" price for it (null = not
// set). fixify-server src/models-db/providers.ts:46-49.
export interface OfferedCategory {
  id: number;
  name: string;
  baseRate: string | null;
}

// A review on a public profile: no request id and no reviewer. createdAt is a
// wall-clock time. fixify-server src/controllers/providers.ts:40-47.
export interface PublicReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

// One weekly working window, "HH:MM"; weekday 0 is Sunday.
// fixify-server src/models-db/providers.ts:253-258, src/libraries/slot-rules.ts:29.
export interface WeeklyHours {
  weekday: number;
  startTime: string;
  endTime: string;
}

// The public profile, shaped at fixify-server src/controllers/providers.ts:50-64
// from ProviderProfileDetails (src/libraries/providers.ts:137-143) and
// ProviderProfile (src/models-db/providers.ts:17-20). Returned whether or not
// the provider is accepting. rating covers every review; reviews holds the 20
// newest (src/libraries/providers.ts:37,145).
export interface ProviderDetails extends ProviderSummary {
  bio: string | null;
  phone: string;
  categories: OfferedCategory[];
  rating: RatingSummary;
  reviews: PublicReview[];
  availability: WeeklyHours[];
}

// fixify-server src/controllers/providers.ts:74.
export interface ProviderDetailsResponse {
  provider: ProviderDetails;
}

// A suggested booking: wall-clock start and end. fixify-server
// src/libraries/providers.ts:40-43; at most 3 a day and 10 over the next 7
// days, earliest first (src/libraries/slot-rules.ts:68-108).
export interface Slot {
  start: string;
  end: string;
}

// fixify-server src/controllers/providers.ts:129.
export interface ProviderSlotsResponse {
  slots: Slot[];
}

// GET /providers/:id — authenticated. A 404 when there is no such provider
// (src/libraries/providers.ts:150-152); the id is a UUID
// (src/routes/providers.schema.ts:102-104).
export function getProvider(id: string): Promise<ProviderDetailsResponse> {
  return apiRequest<ProviderDetailsResponse>(`/providers/${encodeURIComponent(id)}`);
}

// PATCH /providers/me: src/routes/providers.schema.ts:39-46. Strict, at least
// one field; the client changes whether the provider takes new jobs, or their
// district (one of GET /districts).
export type UpdateOwnProviderBody = { isAccepting: boolean } | { area: string };

// PATCH /providers/me — the signed-in provider. Answers with their profile in
// the GET /providers/:id shape (src/controllers/providers.ts:77-87).
export function updateOwnProvider(body: UpdateOwnProviderBody): Promise<ProviderDetailsResponse> {
  return apiRequest<ProviderDetailsResponse>('/providers/me', { method: 'PATCH', body });
}

// PUT /providers/me/categories: src/routes/providers.schema.ts:52-76. The whole
// set at once: 1 to 50 trades, each once. A null rate is no rate, so a kept
// trade must send its rate back or lose it. An unknown id is a 400.
export interface ReplaceOwnCategoriesBody {
  categories: { categoryId: number; baseRate: string | null }[];
}

// The trades as stored, sorted by name (src/libraries/providers.ts:191-210).
export interface ReplaceOwnCategoriesResponse {
  categories: OfferedCategory[];
}

export function replaceOwnCategories(
  body: ReplaceOwnCategoriesBody,
): Promise<ReplaceOwnCategoriesResponse> {
  return apiRequest<ReplaceOwnCategoriesResponse>('/providers/me/categories', {
    method: 'PUT',
    body,
  });
}

// PUT /providers/me/availability: src/routes/providers.schema.ts:81-100. The
// whole week at once: at most 21 windows, "HH:MM", each ending after it starts;
// an empty list clears the hours. Overlapping windows on one day are a 400
// (src/libraries/providers.ts:222-232).
export interface ReplaceOwnAvailabilityBody {
  availability: WeeklyHours[];
}

// Answers with the hours as stored, sorted by weekday and start
// (src/controllers/providers.ts:103-115, src/libraries/providers.ts:214-238).
export interface ReplaceOwnAvailabilityResponse {
  availability: WeeklyHours[];
}

export function replaceOwnAvailability(
  body: ReplaceOwnAvailabilityBody,
): Promise<ReplaceOwnAvailabilityResponse> {
  return apiRequest<ReplaceOwnAvailabilityResponse>('/providers/me/availability', {
    method: 'PUT',
    body,
  });
}

// GET /providers/:id/slots — authenticated. Query mirrors
// providerSlotsQuerySchema (src/routes/providers.schema.ts:11-16,34): a whole
// number of minutes, 15–1440. A 409 when the provider isn't accepting
// (src/libraries/providers.ts:126-130).
export function listProviderSlots(
  id: string,
  durationMinutes: number,
): Promise<ProviderSlotsResponse> {
  return apiRequest<ProviderSlotsResponse>(
    `/providers/${encodeURIComponent(id)}/slots?durationMinutes=${durationMinutes}`,
  );
}
