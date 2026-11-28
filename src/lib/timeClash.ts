import { ApiError } from '@/lib/apiClient';
import { CONFLICT_CODE } from '@/lib/enums';

// A time that clashes: the words, the same on the profile, the booking form
// and a job's change of time, and the booking a refusal names.
// fixify-server src/libraries/slot-reservation.ts.

// SLOT_HELD: the provider's booked visit or a quote out holds the time.
export const SLOT_HELD_MESSAGE = 'This time was just taken. Go back and choose another time.';

// CUSTOMER_TIME_CONFLICT, or a slot marked with the customer's own booking.
export const OWN_BOOKING_MESSAGE = 'You already have a booking at this time.';

// The customer's own booking a CUSTOMER_TIME_CONFLICT names
// (error.details.requestId); null for any other error.
export function conflictingRequestId(err: unknown): string | null {
  return err instanceof ApiError && err.code === CONFLICT_CODE.CUSTOMER_TIME_CONFLICT
    ? (err.details?.requestId ?? null)
    : null;
}
