# Server contract and feature rules

What the client needs to know about the API, beyond the core rules in CLAUDE.md ("Server and
state"). Server-side rules live in `../fixify-server/CLAUDE.md`: do not restate or reason about
them here. Before typing any endpoint, read that file and the server's `src/routes/*.schema.ts`.

## API basics

- **No `/api` prefix.** Routes are mounted at the root (`/auth`, `/users`, …).
- **Errors are `{ error: { code, message, details? } }`.** `details` holds extra string fields
  on a refusal the client acts on (`ApiError.details`). Three codes send one:
  `CUSTOMER_TIME_CONFLICT` (`requestId`), `CANCEL_WINDOW_CLOSED` (`closesAt`, `reopensAt`) and
  `RETURN_VISIT_PRICE` (`cap`). Every 401 on an authenticated call goes to
  `AuthStore.handleUnauthorized` and signs the user out.
- **Status transitions can legitimately fail.** The server validates against persisted state,
  so a stale screen can send an invalid transition. Surface the error and refetch; do not
  retry.
- **A quote holds the time** (booking conflicts, decided 2026-11-28; server `5eacffb`…`0559866`,
  deployed to live 2026-11-28). A provider's time is held by an open visit or a pending
  request with a quote out (`priceStatus` `proposed`); a request without a quote holds nothing.
  - `POST /requests` (also from a session) and `POST /requests/:id/requested-start`: `409
    CUSTOMER_TIME_CONFLICT` when the customer's own pending request or booked visit, with any
    provider, overlaps (`error.details.requestId` names it; the booking form offers "Open that
    booking"), then `409 SLOT_HELD` for the provider's held time. Changing the time of a quoted
    request withdraws the quote (`priceStatus` `none`, `price` null); the event
    `requested_start_changed` carries `quoteReset` and, then, `previousPrice` (timeline: "· quote
    withdrawn").
  - A first quote (also a re-quote after a decline): `409 SLOT_HELD` ("You already have a quote
    out or a booking at this time"). It rejects the provider's other pending requests at an
    overlapping time with no quote out, each with the event `request_auto_rejected`
    (`details.reason` `SLOT_TAKEN`, actor the provider). Every request response carries
    `rejectReason` (`SLOT_TAKEN` or null, server `63bd215`), so lists, Homes and both job
    screens read "Time taken" (`lib/jobStatus jobStatusView`). Declining the quote frees the
    time; the rejected requests stay rejected.
  - `GET /providers/:id/slots` leaves out held times and marks each slot with
    `conflictRequestId`, the caller's own overlapping booking or null. The profile labels such a
    time "· Your booking" and, when it is chosen, shows "You already have a booking at this
    time" and "Open that booking" in place of Request this time; while changing a job's time,
    that job's own mark is ignored (`ProviderProfileStore` `slotClash`).
  - Reschedules (server `429f9b6`): proposing or accepting a visit's new time on the
    customer's other booking is `409 CUSTOMER_TIME_CONFLICT`; `details.requestId` goes only to
    the customer, the provider gets "The customer has another booking at that time." The
    customer's New time picker marks those times and, when one is chosen, offers "Open that
    booking" in place of Propose (`RescheduleFormStore` `clashingStarts`, `selectedClash`;
    `SlotFormFooter` `clash`). A provider's slots are never marked; the follow-up picker has none.
- **Accepting a quote can return a conflict.** Accepting books the visit, and the time may have
  gone since (another visit; a quote can't hold it any more). On a 409, show a clear message and
  refetch the request. This is an expected path, not an edge case. Quote accept, reschedule
  accept and follow-up visits refuse an overlap with `CONFLICT`.
- **Booked times that pass** (`docs/server-asks-2026-11-23.md`; on live, server `3fe4995`,
  seen 2026-11-28). Each refusal is still a 409:
  - Accepting a quote after the requested start: `409 REQUESTED_START_PASSED`; a slot taken
    stays `CONFLICT`. Both lead to "Pick another time"; the code alone says which (SC3 removed
    the phone-clock fallback, `JobStore` `actionErrorMessage`).
  - A first quote on a pending request past its requested start: `409 REQUESTED_START_PASSED`;
    the customer picks a new time first. Revised quotes and reject are unaffected.
  - A pending request 24 h past its requested start is cancelled by the server (checked every
    15 min), with the event `request_expired`, actor null, in the timeline and both parties'
    notifications. No new status; `priceStatus` is left as it was. Cancelling it after is
    `409 INVALID_TRANSITION`. Both job screens band a cancelled job "Expired" when its timeline
    holds that event (`lib/jobStatus hasExpired`); lists still say Cancelled.
  - Starting a visit more than 24 h before its `scheduledStart`: `409 CONFLICT` with a message
    naming the day. A stale start is the same `CONFLICT`, so the server's text is shown only
    when the phone's clock puts the visit more than 24 h away (`ProviderJobStore`
    `actionErrorMessage`; a distinct code is ask S4). Late starts are always allowed.
- **Prices are exact decimals, delivered as strings.** Never parse a price into a float, never
  do arithmetic on it in the client. Format for display only.

## Cancelling and the cancel window

Server `3950124`, `6130075` (deployed 2026-11-30); live `/docs` `POST /requests/{id}/cancel`.

- `POST /requests/:id/cancel` takes a required, strict body `{ reason, note? }`. No body is a
  400, so an APK built before client A cannot cancel.
  - Customer reasons: `changed_plans`, `found_someone_else`, `provider_no_show`, `other`.
  - Provider reasons: `cannot_make_it`, `customer_no_show`, `job_not_suitable`, `other`.
  - A reason outside the caller's role list: 400 `VALIDATION_FAILED`.
  - `note`: trimmed, at most 300 characters, required with `other`; a blank note counts as
    absent.
- **The window** applies only to a `scheduled` job, on its earliest open visit: closed from
  `closesAt` (start − 3 h; exactly at `closesAt` is closed) until `reopensAt` (that visit's
  scheduled end).
  - Inside it, any reason but `other`: 409 `CANCEL_WINDOW_CLOSED`,
    `error.details: { closesAt, reopensAt }`.
  - `other` with a note inside it: 200, a late cancel.
  - Pending and in-progress jobs, and a visit past its end (a missed visit), cancel freely.
- **Reads.** `GET /requests` and `GET /requests/:id` carry
  `cancelWindow: { closesAt, reopensAt } | null` (null on any job that is not `scheduled`).
  Beirut wall-clock strings like every API time. The client compares them with the clock and
  keeps no 3-hour constant of its own; it never computes the window. The visit-action responses
  do not carry it.
- The client's clock can be wrong: a 409 `CANCEL_WINDOW_CLOSED` is an expected path; show it
  and refetch.
- Event `request_cancelled`: `details: { from, reason, note?, late? }`; `late: true` only on a
  late cancel. `request_expired` is unchanged (no actor, no details).

## Rejecting a request

Server `7406219`; live `/docs` `POST /requests/{id}/reject`.

- Provider only, while pending. A normal request takes no body, as before; sending a reason
  is a 400.
- A return visit (below) needs `{ reason, note? }`: `not_related_to_my_work`, `cannot_come`,
  `other`; `note` as for cancel (≤ 300, trimmed, required with `other`).
- Event `request_rejected`: `details: { reason, note? }` on a return visit; null otherwise.

## Return visits

Server `b9c61ad`, `7406219` (migration 013, deployed 2026-11-30). A return visit is a **new
request** linked to the customer's completed job with the same provider and trade, asked for
free or below the original price because the work wasn't right. It is not a follow-up visit
(`POST /requests/:id/visits`, a visit the provider adds to a job in progress); the two never
share a path.

- `GET /requests/return-match?providerId=&categoryId=` (strict query; the caller as customer)
  → `{ match: { requestId, price, completedAt } | null }`. The match is the customer's most
  recently completed job with that provider in that category, completed less than 24 h ago,
  with no pending, scheduled or in-progress return visit to it. No fallback to an older job.
- `POST /requests`, both shapes, takes `isReturnVisit: boolean` (default false). The server
  re-checks the match at booking: linked if it holds, otherwise a normal request with no
  error. The 201's `request.returnOfRequestId` says which (the id, or null).
- Every request carries `returnOfRequestId: string | null`. The list, the detail and the
  visit-action responses also carry `returnOf: { requestId, price, completedAt } | null`, for
  both roles; `price` is the original job's final price.
- Event `request_created`: `details.returnOfRequestId` when linked. No separate event.
- **Quotes.** `POST /requests/:id/quote` accepts `"0"` in the schema.
  - Normal request: `0` is still 400 `VALIDATION_FAILED` "Price must be greater than 0".
  - Return visit, first or revised quote: `0` (free) or strictly below `returnOf.price`;
    otherwise 400 `RETURN_VISIT_PRICE`, `error.details: { cap }` (the original's price string).
    The cap holds after the 24 h (the link is permanent). A chain only gets stricter: a cap of
    `"0.00"` allows only `0`.
- **Mark paid.** A completed job priced `"0.00"`: 409 `CONFLICT` "A free job has nothing to
  pay".

## `api/` types

Every `api/` type cites the server `file:line` it mirrors. Request bodies and query types cite
`src/routes/*.schema.ts`; response types cite the controller or model that shapes them.
Re-check a type whenever its source changes, and fix an `api/` file's older citations when
that file is touched.

## Domain constants (`src/lib/enums.ts`)

Every server vocabulary the client uses (request status, price status, visit status, event
types, sort values, …) is an `as const` object with a derived union, e.g.
`export type RequestStatus = (typeof REQUEST_STATUS)[keyof typeof REQUEST_STATUS]`.

- No TypeScript `enum`: server JSON is plain strings, and an enum would need a cast at the API
  boundary.
- Values match the server exactly, and each cites the server constant it copies
  (`src/constants/*.ts`, or `schema.sql` where none exists).
- Code compares against the constant, never a string literal.
- An unrecognised value is a bug to surface, not a value to render raw.

## Staying up to date

There is no websocket layer and no push, and there will not be. A screen learns about changes
by refetching on focus and by pull-to-refresh where the user expects it. The notification feed
works the same way. No polling interval, no retry layer; if a screen genuinely needs faster
updates, stop and ask.

**The one sanctioned exception is AI intake analysis.** While an analysis is pending, the store
that owns it polls its status every 2 s, only while that screen is focused, and stops at the
first result that isn't pending. If 60 s pass without a result, polling stops and the screen
shows the failed state, the same as `aiStatus = failed`. No other screen polls; a new case
needs its own decision recorded in CLAUDE.md first.

## AI intake in the UI

Analysis runs server-side on the intake session when the customer asks for a diagnosis, before
any request exists, so the customer's flow has a genuine pending state. Treat it as a
first-class state, not a spinner over nothing.

- **Analyzing**: show progress and "usually takes 10–20 seconds". This pause is part of the
  experience.
- **Done**: render the suspected problem, confidence, explanation and suggested trade. There
  are no tags. The customer may change the trade, and confirms urgency at booking; nothing
  else is editable. Booking from the session sends only the trade, urgency, address, provider
  and slot. The AI proposes, the customer confirms.
- **Failed**: the request is still valid. Show the customer's own description and let them
  pick a category manually. Never block submission or show an error screen.

Never present an AI suggestion as a settled fact. Confidence is displayed, not hidden.

**Diagnosis fields from prompt v5** (fixify-server `18bcbbd`, `diagnosis-schema.ts`):
`observations` is 1–4 short facts the AI read from the messages or photos, `[]` on a
diagnosis stored before v5; `missingInfo` is `{ kind: 'photo' | 'detail', ask }` or `null`.
Both are always present in the session and the issue card; a diagnosis without them is
malformed (`lib/diagnosis` `isWellFormedDiagnosis`), so the client needs the server deployed
first. The observations show on every diagnosis card ("What it noticed"). `missingInfo.ask`
already ends the AI's message (`aiMessageBody`), so no screen repeats it.

**Photo boxes from prompt v8** (fixify-server `diagnosis-schema.ts` `observationPhotos`,
additive): `observations` stays `string[]`, unchanged. A new field `observationPhotos` has the
same length and order: each entry is `{ photoId, box }` or `null`. `photoId` is an intake photo
id from the session's messages (the photos the customer sent, served by the existing intake
photo route to the customer and the assigned provider). `box` is `[ymin, xmin, ymax, xmax]`, each
an integer 0–1000 relative to that photo's width and height, origin top-left, with
ymin < ymax and xmin < xmax (the server already dropped any box that breaks this). `null` means
a fact from the text or a box that can't be drawn; on a diagnosis made before v8 every entry is
`null`. It is present on the session and on the issue card. A server deployed before v8 doesn't
send it, so treat a missing field as all `null` and keep `isWellFormedDiagnosis` passing without
it. Drawing: scale the box to the rendered image (`top = ymin / 1000 × height`, and so on);
it is a hint on an AI suggestion, never shown as a settled fact.

## Photos

- Use the Expo image picker. Cap the count and compress on the phone before upload: long edge
  about 1280 px, JPEG quality about 80%.
- A message's photos upload in one multipart request with its text, and `fetch` reports no
  upload progress, so a sending message shows one sending state, not per-photo progress.
  Photos can be removed until it is sent.
- A failed photo upload must not lose the request being composed.

## Voice notes

Server contract of 2026-12-01 (fixify-server S2a/S2b/S3; `api/intake.ts`).

- Sending: one multipart file field `audio` per message, sent as `voice.m4a`, `audio/mp4`,
  alongside `body` and `photos`. A message needs text, a photo or a voice note.
- The server checks the bytes: AAC in .m4a, one audio track. Record mono, 44.1 kHz,
  **64 kbps set explicitly** (the phone's default is about 130 kbps, close to the cap at 60 s).
- Limits: stop at 60 s (the server measures and refuses over 61 s, 400); 1 MB (413); not
  AAC/m4a or a video (400); 3 per session (400 `SESSION_VOICE_CAP_REACHED`; the mic is off
  once the session has 3 messages with `audio`). The client sends no duration.
- Reading: every message view (session, add-message response, issue card) carries
  `audio: { url, seconds } | null`. `seconds` (1–60) labels "0:42" without loading the file.
  A server before voice notes leaves `audio` out: read that as `null`.
- Playing: GET the `url` with the bearer token, like photos; `audio/mp4`, Range supported.
  403 for anyone but the session's customer and the assigned provider; 404 when the clip or
  its file is missing: show "Voice note unavailable". Providers only play.
- S3: a voice note counts as describing the problem for Get diagnosis and booking.
  `SESSION_HAS_NO_TEXT` keeps its code and now means no text and no voice note. A voice turn
  appears in the request description as "Voice note (0:42)".

## Where: address, map pin and directions

- A booking sends `addressText` (required, 1–300) and, optionally, the map pin and directions
  (fixify-server migration 012, `routes/requests.schema.ts` `bookingBase`): `latitude` and
  `longitude` both or neither, numbers inside `PIN_BOUNDS` (the client's `lib/geo`
  `LEBANON_BOUNDS`) with at most 6 decimals; `addressDetails` 1–300, left out when blank.
- Every request read returns `latitude`, `longitude` (numbers) and `addressDetails`, null when
  not given and on every request booked before M0. The pin is for the provider's directions
  only: nothing searches, sorts or measures by it.

## Contact, calendar and notifications

- Contact is a Call button that opens the phone dialer, on both job screens and the
  provider's profile. There is no chat. A job's number is `otherPartyPhone` (`RequestNames`,
  fixify-server `src/models-db/requests.ts`): the other party's, on `GET /requests`,
  `GET /requests/:id` and the visit actions; never on a bare action response.
  `providerPhone` is gone. The profile's number is `GET /providers/:id`'s phone.
- "Add to calendar" appears under the next visit, on both job screens, while that visit is
  `scheduled` (a booked job, or an in-progress job's follow-up). Nothing goes to the server:
  the calendar app gets the visit's start and end (Beirut wall-clock, as instants), the
  address as the location, the description as notes, and a reminder an hour before.
- Opening the feed marks nothing. Tapping a notification marks only that one
  (`POST /notifications/:id/read`); "Mark all as read" sends the `at` of the newest
  notification shown, unchanged. Either updates the row only once the server confirms.

## Rescheduling a visit

- `POST /requests/:id/visits/:visitId/reschedule` with `{ start }` proposes a new start. The
  visit keeps its length. Accept, decline and withdraw are `…/reschedule/accept`, `/decline`
  and `/withdraw`, each with no body (`fixify-server src/libraries/visits.ts`,
  `visit-rules.ts`).
- Either side proposes, while the job is `scheduled` or `in_progress` and the visit is
  `scheduled`. There is one open proposal per visit. The other side accepts or declines, and
  the proposer withdraws.
- On a `scheduled` job, proposing inside the cancel window (from 3 h before the visit starts
  until its scheduled end) is 409 `CANCEL_WINDOW_CLOSED` with the same details as a cancel
  (server `6130075`). Accepting, declining and withdrawing an earlier proposal stay allowed. A
  job `in_progress` (follow-up visits) has no window.
- The visit carries the proposal as `proposedStart` and `proposedBy`, the proposer's role.
  Starting the visit clears it.
- A customer's new time must fit the provider's working hours. Both sides pick from
  `GET /providers/:id/slots` at the visit's length (`lib/dateTime` `minutesBetween`).
- The client offers this only for the next visit. Once the proposed time has passed by the
  phone's clock, Accept is hidden and only Keep current time or Withdraw remain. If it passes
  between render and tap, the server refuses it (409 `CONFLICT`), and the client says "That
  time is no longer free, or has passed." A 403, or any other 409, means the screen was stale: "This job
  changed. Here's the latest." Every answer refetches the job.

## Quote card and timeline

- **The quote card is one component, used twice**: for the initial quote and for a revised
  mid-job quote. Do not build a second one. The difference is a reason string and a photo.
- **The timeline renders unknown event types gracefully.** New event types will arrive without
  the client changing. An unrecognised type renders as a generic entry with its timestamp,
  never as a crash or a blank row.
