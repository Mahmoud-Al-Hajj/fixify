# Watch items

Known oddities and accepted risks. Not bugs to fix now; recheck them when working nearby.

- **Unexplained wrong landings**, each seen once and not reproduced (2026-10-17). A fresh
  launch after `pm clear` opened `/login` instead of Welcome (C0-2, before `(onboarding)` had
  `initialRouteName`). On the first launch after install, tapping "Looking for Tasker" opened
  signup instead of step-1 (C0-1).
- **A booking that timed out but went through**, accepted for the MVP (2026-10-18, updated
  2026-11-23). `POST /requests` has no idempotency key. If a booking times out after the server
  created it, booking the same time again is now refused, not duplicated: the server checks the
  customer's own pending requests to that provider (409 TIME_OVERLAP, `slot-reservation.ts
  assertRequestTimeFree`), and a booking from an intake session also gets 409
  SESSION_ALREADY_BOOKED. The customer then sees the server's overlap message for a booking that
  did go through; it is on their Jobs tab. Picking a different time still creates a second
  request. The Book guard in `BookingFormStore.submit` only stops taps while a submit is in
  flight.
