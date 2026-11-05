import { apiRequest } from '@/lib/apiClient';
import type { PriceStatus, RequestStatus, ServiceType } from '@/lib/enums';

// POST /requests from a search: fixify-server src/routes/requests.schema.ts:49-65
// (bookingBase plus fromSearchSchema). requestedStart is a wall-clock time sent
// exactly as the server returned it (:9-11); serviceType defaults to null and
// is left out. Description 1–2000 and address 1–300, both trimmed; the
// duration 15–1440 minutes.
export interface CreateRequestBody {
  providerId: string;
  categoryId: number;
  description: string;
  addressText: string;
  requestedStart: string;
  estimatedDurationMinutes: number;
  isUrgent: boolean;
}

// POST /requests from an intake session: src/routes/requests.schema.ts:49-56
// (bookingBase) and :67-72 (fromSessionSchema, strict). The server derives the
// description, service type and duration from the session, so sending any of
// them is a 400.
export interface CreateSessionRequestBody {
  intakeSessionId: string;
  providerId: string;
  categoryId: number;
  addressText: string;
  requestedStart: string;
  isUrgent: boolean;
}

// A request as the server stores it: fixify-server src/models-db/requests.ts:20-45.
// Prices are decimal strings; times are wall-clock.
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
