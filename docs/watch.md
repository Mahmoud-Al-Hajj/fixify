# Watch items

Known oddities and accepted risks. Not bugs to fix now; recheck them when working nearby.

- **Unexplained wrong landings**, each seen once and not reproduced (2026-10-17). A fresh
  launch after `pm clear` opened `/login` instead of Welcome (C0-2, before `(onboarding)` had
  `initialRouteName`). On the first launch after install, tapping "Looking for Tasker" opened
  signup instead of step-1 (C0-1).
- **Duplicate requests after a timeout**, accepted for the MVP (2026-10-18). `POST /requests`
  has no idempotency key and the server accepts identical requests. If a booking times out
  after the server created it, booking again creates a second request. The Book guard in
  `BookingFormStore.submit` only stops taps while a submit is in flight.
