// Booking from an intake session: which session, and the job length the
// provider list and profile ask for times for. It travels in route params
// from the intake screen through the list and profile to the booking, so the
// plain Home → trade search never carries it.
export interface SessionBooking {
  intakeSessionId: string;
  durationMinutes: number;
  // The diagnosis called it urgent and the customer kept its trade; presets
  // Urgent at booking.
  isUrgent: boolean;
}

// A type, not an interface: expo-router's route params need an index signature.
export type SessionBookingParams = {
  intakeSessionId?: string;
  durationMinutes?: string;
  isUrgent?: string;
};

// The length when the customer didn't keep the diagnosed trade: the server's
// default visit length (fixify-server src/constants/booking.ts:3).
export const DEFAULT_JOB_MINUTES = 60;

// Slot lengths the server accepts: src/routes/providers.schema.ts:11-16.
const MIN_MINUTES = 15;
const MAX_MINUTES = 1440;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function toSessionBookingParams(
  session: SessionBooking | null,
): Required<SessionBookingParams> | Record<string, never> {
  if (session === null) return {};
  return {
    intakeSessionId: session.intakeSessionId,
    durationMinutes: String(session.durationMinutes),
    isUrgent: String(session.isUrgent),
  };
}

// Null unless the session and length are present and well formed. Anything but
// "true" is not urgent.
export function fromSessionBookingParams({
  intakeSessionId,
  durationMinutes,
  isUrgent,
}: SessionBookingParams): SessionBooking | null {
  if (intakeSessionId === undefined || durationMinutes === undefined) return null;
  if (!UUID.test(intakeSessionId) || !/^[1-9]\d*$/.test(durationMinutes)) return null;
  const minutes = Number(durationMinutes);
  if (minutes < MIN_MINUTES || minutes > MAX_MINUTES) return null;
  return { intakeSessionId, durationMinutes: minutes, isUrgent: isUrgent === 'true' };
}
