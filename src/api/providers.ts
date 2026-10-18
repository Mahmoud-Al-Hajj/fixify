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
