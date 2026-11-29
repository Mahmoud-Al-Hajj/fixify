import { apiRequest } from '@/lib/apiClient';
import type { ProviderSort } from '@/lib/enums';

// Query for GET /providers. Mirrors listProvidersQuerySchema in fixify-server
// src/routes/providers.schema.ts listProvidersQuerySchema: area is one of GET
// /districts (an unknown one is a 400), durationMinutes defaults to 60
// (durationMinutes), sort to
// rating.
export interface ListProvidersQuery {
  categoryId: number;
  area?: string;
  durationMinutes?: number;
  sort?: ProviderSort;
}

// fixify-server src/models-db/providers.ts ProviderSummary. avatarUrl is always null
// today: no route sets it.
export interface ProviderSummary {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  area: string | null;
  yearsExperience: number | null;
  isAccepting: boolean;
}

// fixify-server src/models-db/reviews.ts RatingSummary. average is null with
// no reviews (src/libraries/providers.ts NO_RATINGS).
export interface RatingSummary {
  average: number | null;
  count: number;
}

// One search result, shaped in fixify-server src/controllers/providers.ts
// listProvidersHandler from ProviderMatch (src/libraries/providers.ts). baseRate is the "from"
// price for the searched trade; earliestSlot is a wall-clock time, null when
// fully booked over the next 7 days.
export interface ProviderSearchResult extends ProviderSummary {
  baseRate: string | null;
  rating: RatingSummary;
  earliestSlot: string | null;
}

// fixify-server src/controllers/providers.ts listProvidersHandler.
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
// set). fixify-server src/models-db/providers.ts OfferedCategory.
export interface OfferedCategory {
  id: number;
  name: string;
  baseRate: string | null;
}

// A review on a public profile: no request id and no reviewer. createdAt is a
// wall-clock time. fixify-server src/controllers/providers.ts toPublicReview.
export interface PublicReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

// One weekly working window, "HH:MM"; weekday 0 is Sunday.
// fixify-server src/models-db/providers.ts WeeklyHours, src/libraries/slot-rules.ts
// computeFreeWindows.
export interface WeeklyHours {
  weekday: number;
  startTime: string;
  endTime: string;
}

// The public profile, shaped in fixify-server src/controllers/providers.ts
// toProviderResponse from ProviderProfileDetails (src/libraries/providers.ts)
// and ProviderProfile (src/models-db/providers.ts). Returned whether or not
// the provider is accepting. rating covers every review; reviews holds the 20
// newest (src/libraries/providers.ts PROFILE_REVIEW_LIMIT).
export interface ProviderDetails extends ProviderSummary {
  bio: string | null;
  phone: string;
  categories: OfferedCategory[];
  rating: RatingSummary;
  reviews: PublicReview[];
  availability: WeeklyHours[];
}

// fixify-server src/controllers/providers.ts getProviderHandler.
export interface ProviderDetailsResponse {
  provider: ProviderDetails;
}

// A suggested booking: wall-clock start and end. fixify-server
// src/libraries/providers.ts Slot; at most 3 a day and 10 over the next 7
// days, earliest first (src/libraries/slot-rules.ts proposeSlots). Times held
// by the provider's visits or quotes out are left out. conflictRequestId: the
// caller's own booking (any provider) overlapping it, which would make
// booking or moving to it a CUSTOMER_TIME_CONFLICT; null otherwise, always
// null for a provider.
export interface Slot {
  start: string;
  end: string;
  conflictRequestId: string | null;
}

// fixify-server src/controllers/providers.ts getProviderSlotsHandler.
export interface ProviderSlotsResponse {
  slots: Slot[];
}

// GET /providers/:id — authenticated. A 404 when there is no such provider
// (src/libraries/providers.ts getProviderProfile); the id is a UUID
// (src/routes/providers.schema.ts providerIdParamsSchema).
export function getProvider(id: string): Promise<ProviderDetailsResponse> {
  return apiRequest<ProviderDetailsResponse>(`/providers/${encodeURIComponent(id)}`);
}

// PATCH /providers/me: src/routes/providers.schema.ts updateOwnProviderSchema. Strict, at least
// one field; the client changes whether the provider takes new jobs, their
// district (one of GET /districts), or their bio (trimmed, 1 to 1000
// characters; null clears it).
export type UpdateOwnProviderBody =
  { isAccepting: boolean } | { area: string } | { bio: string | null };

// PATCH /providers/me — the signed-in provider. Answers with their profile in
// the GET /providers/:id shape (src/controllers/providers.ts updateOwnProviderHandler).
export function updateOwnProvider(body: UpdateOwnProviderBody): Promise<ProviderDetailsResponse> {
  return apiRequest<ProviderDetailsResponse>('/providers/me', { method: 'PATCH', body });
}

// PUT /providers/me/categories: src/routes/providers.schema.ts
// replaceOwnCategoriesSchema. The whole
// set at once: 1 to 50 trades, each once. A null rate is no rate, so a kept
// trade must send its rate back or lose it. An unknown id is a 400.
export interface ReplaceOwnCategoriesBody {
  categories: { categoryId: number; baseRate: string | null }[];
}

// The trades as stored, sorted by name (src/libraries/providers.ts replaceOwnCategories).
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

// PUT /providers/me/availability: src/routes/providers.schema.ts
// replaceOwnAvailabilitySchema. The
// whole week at once: at most 21 windows, "HH:MM", each ending after it starts;
// an empty list clears the hours. Overlapping windows on one day are a 400
// (src/libraries/providers.ts replaceOwnAvailability).
export interface ReplaceOwnAvailabilityBody {
  availability: WeeklyHours[];
}

// Answers with the hours as stored, sorted by weekday and start
// (src/controllers/providers.ts replaceOwnAvailabilityHandler,
// src/libraries/providers.ts replaceOwnAvailability).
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
// providerSlotsQuerySchema (src/routes/providers.schema.ts durationMinutes): a whole
// number of minutes, 15–1440. A 409 when the provider isn't accepting
// (src/libraries/providers.ts getProviderSlots).
export function listProviderSlots(
  id: string,
  durationMinutes: number,
): Promise<ProviderSlotsResponse> {
  return apiRequest<ProviderSlotsResponse>(
    `/providers/${encodeURIComponent(id)}/slots?durationMinutes=${durationMinutes}`,
  );
}
