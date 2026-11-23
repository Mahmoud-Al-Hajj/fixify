# Server asks: booked times (2026-11-23)

**Status:** S1–S3 done on the server's `dev` and verified on `fixify_verify` (2026-11-23), not
yet on live. S1b (the same code on a first quote) is in progress there. The client side is SC1
(codes and event) and SC2 (the expired band), PROGRESS.md "Times and reviews".

**S4 (added after S3 landed).** S3's early-start refusal is a plain `CONFLICT`, the same code
`startRequest` and `startNextVisit` send for a stale screen ("Request was changed by another
action…", "no scheduled visit to start", "already in progress"). The client shows the
server's text only when its clock puts the visit more than 24 h away, and "This job changed"
otherwise. A distinct code (e.g. `START_TOO_EARLY`, still 409) would let it drop that clock
check.

Three changes in `fixify-server` for times that pass while a job waits. The server checks "now"
only when a request is booked, when a pending request's time changes, when a quote is
accepted, when a new visit time is proposed or accepted, and when a follow-up is added. It
never checks the time of start, complete or cancel, and nothing expires on its own.

The client handles all of this from the server's times and the phone's clock (PROGRESS.md,
"Times and reviews", T1–T4), so no client step waits on these. Each item below makes the
client simpler or the data more honest once it is on `fixify_verify` and live. Ordered by
value.

## S1: a separate code when the requested time has passed

**Why.** `POST /requests/:id/quote/accept` answers 409 `CONFLICT` both when the slot was just
taken (`src/libraries/slot-reservation.ts reserveSlot`) and when the requested start has passed
(`src/libraries/quotes.ts acceptQuote`). The client can only tell the two apart by comparing the
requested start with the phone's clock (T1), which a wrong phone clock breaks.

**Contract.** `acceptQuote` throws
`new ConflictError("The requested start time has passed; …", ERROR_CODE.REQUESTED_START_PASSED)`
for the passed time, and `ERROR_CODE` gains `REQUESTED_START_PASSED`. Still 409, so older
clients keep working.

**Client after.** `CONFLICT_CODE.REQUESTED_START_PASSED` in `lib/enums.ts`. JobStore maps it to
"The time you asked for has passed. Pick a new time." and drops the clock comparison from its
error path. The on-screen notice before tapping (T1) stays clock-based.

## S2: pending requests expire

**Why.** A pending request whose requested time has passed stays pending forever, on both job
lists. The provider can still quote it, and the customer can only answer by picking a new
time. With no quote after a day, the job is dead, but neither side is told so.

**Contract.**
- A scheduled task (every 15 minutes, or on server start and then hourly) cancels each
  `pending` request whose `requested_start` is more than 24 hours past. It uses the same
  transition and lock as `cancelRequest`, with no actor.
- A new job event `request_expired` (`JOB_EVENT_TYPE.REQUEST_EXPIRED`), with no actor and no
  details, goes in `PUBLIC_DETAILS` and the notification feed for both parties.
- No new request status: an expired request is `cancelled`, so the six statuses stay.

**Client after.** `JOB_EVENT_TYPE.REQUEST_EXPIRED` in `lib/enums.ts`. The timeline and
notifications line reads "Expired: the requested time passed with no booking" (lib/jobEvents),
and the cancelled band says "Expired" when the last event is that one. Until then, T1's notice
covers it.

**Open question for the server.** 24 hours past the requested time, or 24 hours after the
provider's last action? The first is simpler and matches T4's threshold.

## S3: should Start be refused well before the booked day?

**Why.** `startRequest` accepts any time, days early or late. The client already asks before
a start on another day than the booked one (`ProviderJobStore.offDayStart`), so a mis-tap is
covered, but the server trusts any client.

**Contract (if wanted).** `startRequest` and `startNextVisit` refuse a start more than 24
hours before the visit's `scheduled_start`: 409 `CONFLICT` with
"This visit is booked for <day>; propose a new time to start earlier." A late start stays
allowed, since a late provider must still be able to start.

**Client after.** No change. The off-day confirm stays, and a refusal shows through the
existing action-error path.

**Recommendation.** Optional. Worth it only if the server should hold the rule on its own;
the demo doesn't need it.
