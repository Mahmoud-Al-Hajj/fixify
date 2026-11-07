# Fixify — Mobile Client

## What this project is

Fixify is a mobile marketplace that connects customers in Lebanon with local skilled
service providers (electricians, plumbers, appliance technicians). It replaces a
word-of-mouth market with a searchable, reputation-backed one.

It is a university capstone project (CSC 299, Haigazian University). The deliverable is a
tested, demonstrable MVP — not a production system. Scope discipline matters more than
feature count.

**Two roles, two interfaces:**

- **Customer** — describe a problem with photos, see the AI's read on it, browse providers
  by trade, pick a time slot, accept or decline a quote, track the job through its visits
  and see when it is marked paid, review the provider once it is done.
- **Provider** — manage trades offered and callout rates, set weekly working hours, toggle
  availability, read job briefs, send quotes, start and complete jobs, mark a job paid
  (cash), view received reviews.

**The central domain rule:** every review is structurally tied to a completed job. A
review cannot exist without a request that reached `completed`, and each request is
reviewable at most once. This is enforced in the database, not only in application code.

**Request lifecycle:**

```
PENDING ──accept quote(C)──> SCHEDULED ──start(P)──> IN_PROGRESS ──complete(P)──> COMPLETED
   │                              │                        │                          │
   ├──reject(P)──> REJECTED       │                        │                    unlocks Review
   └──cancel(C)──> CANCELLED <────┴────────────────────────┘
                                  cancel (C or P)
```

Six statuses: `pending`, `scheduled`, `in_progress`, `completed`, `rejected`, `cancelled`.

**Quote state is separate from job status.** It lives in its own field
(`none` → `proposed` → `accepted` | `declined`) because a revised quote happens while the
job is already `in_progress`. Never render a "quoted" job status — there isn't one.

All transitions are validated server-side. The client never assumes a transition
succeeded, and never renders a state change before the server confirms it.

**Explicitly out of scope.** These were considered and rejected. Do not build, suggest, or
scaffold them, and do not reintroduce them as improvements:

- Location or geospatial search, maps, distance, or GPS (a provider's area is one of the
  fixed districts from `GET /districts`, the customer picks a district to search in, and
  that is the whole feature; a booking address is free text)
- Marking a visit "en route", and an earnings view
- Phone number verification / OTP / SMS codes
- Provider verification / document upload
- Payments, card entry, wallets — price is displayed and agreed in-app, settled in cash
- Chat or messaging
- Real-time / websockets / live subscriptions
- Admin screens or an admin role
- Letting the customer declare their own availability (the provider declares hours; the
  customer picks from what is free)

If a task seems to require one of these, stop and say so.

---

## The domain model

Five concepts. The UI misrepresents the product if these are conflated.

**Request — the job.** Carries the description, address, price, and status. A request
booked from an intake session links to it; the session holds the customer's photos and the
AI diagnosis.

**Visit — one time the provider shows up.** A request has zero or more. This is what makes
rescheduling, follow-ups and multi-day work possible. A booking screen showing a single
date is wrong; it shows a list of visits.

**Job event — an append-only record of every action.** Renders as the vertical progress
timeline, and doubles as the notification feed.

**Intake session — the problem the customer described, before any job exists.** Its
messages carry the customer's text and photos, and it holds the AI diagnosis. Customer
photos exist only here. The provider's job photos (before, after, extra) belong to the
request (`/requests/:id/photos`), added by the provider and seen by both sides.

**Review — one per completed request.**

### Glossary

- **Trade** (UI copy) = **category** (code, API, database). A provider offers trades and the
  customer browses by trade; in code it is `Category`, `categoryIds`, `CategoriesStore` and
  `GET /categories`.

---

## Stack

| Layer    | Choice                                      |
| -------- | ------------------------------------------- |
| Client   | React Native (Expo), TypeScript, MobX       |
| Routing  | Expo Router (file-based, under `src/app/`)  |
| Server   | Express.js + TypeScript, REST               |
| Database | MySQL 8 (InnoDB)                            |
| Auth     | Self-built — bcrypt hashing, JWT sessions   |
| HTTP     | `fetch` in `src/lib/apiClient.ts`; no axios |

No Tailwind. No styled-components. No UI component libraries. Styling is
`StyleSheet.create` driven by tokens from `src/theme/theme.ts`.

React Native Paper was evaluated in C0-3 (2026-10-17) and not adopted: its theme is the
fixed Material 3 role and type scale, so our tokens map onto it only partially; every
component takes an open `style` prop, which our primitives forbid; 5.x is unverified on
RN 0.86 and 6.x is an alpha with breaking changes. Primitives stay custom. A targeted
library for one hard component (date picker, bottom sheet) needs its own decision.

`@likashefqet/react-native-image-zoom` 4.3.0 was adopted in U10c (2026-11-07) for the
full-screen photo viewer (`ui/PhotoViewer`): pinch and double-tap zoom on the UI thread over
the Reanimated and Gesture Handler already installed. `react-native-awesome-gallery` needs
Reanimated 3, and `react-native-image-viewing` was last published in 2022.

Android only, light theme only.

## Structure

- `src/api/`: one file per server resource (`auth`, `users`, `categories`, `providers`,
  `requests`, …). Each exports typed functions whose request and response types match the
  server's `src/routes/*.schema.ts` and controllers exactly. Only these files call
  `apiClient` (`src/lib/apiClient.ts`); stores call `api/`, and screens and components
  never call either.
- `src/stores/`: one MobX store per domain. A store owns its data, loading and error, and
  calls `api/`.
- `src/components/ui/`: screens import UI only from here. A screen never uses a raw styled RN
  piece for something `ui/` already covers.
- Make a component reusable when a second screen needs it, not before. No speculative
  abstractions and no base-screen frameworks.
- No new library without asking first.

---

## The four phases

**Every task runs through all four phases, in order. Phases 1 and 2 produce no file
edits.**

### Phase 1 — Explore

Read before writing. Establish what actually exists rather than what you assume exists.

- Read the files you intend to change, and the files they import.
- List what already exists in `src/components/ui/` before proposing any new component.
- If the task involves a design, name the Figma node you are matching.
- If the task involves state, read the relevant store first.
- If the task consumes an endpoint, state its exact response shape. Do not infer it from
  the screen's needs.

Output: a short statement of what you found. Not a plan yet.

### Phase 2 — Plan

State what you intend to do before doing it.

- Which files you will create or modify, and what changes in each.
- For components: the full props interface, before any implementation.
- For screens: the specific spacing, typography, and color tokens you are targeting.
- For data-loading screens: the loading, empty, and error states, named.
- Any assumption you are making, called out explicitly.
- Any open question — see "When to stop" below.

**Then stop. Wait for confirmation. Do not proceed to Phase 3 unprompted.**

This is a hard gate. A plan that is immediately followed by an implementation in the same
turn has skipped the gate and is wrong regardless of how good the code is.

### Phase 3 — Implement

Build exactly what was confirmed in Phase 2. Nothing more.

- No opportunistic refactors of adjacent code.
- No "while I was in there" fixes.
- If implementation reveals the plan was wrong, stop and return to Phase 2.
- One step per commit by default (a/b only over ~400 estimated code lines).

### Phase 4 — Verify

State how the change was checked.

- Type-check passes (`npx tsc --noEmit`).
- Lint passes.
- For UI: what to look at on screen, given as a phone checklist of at most 5 flows for
  Mahmoud to tap through, and which Figma node to compare against. Jest (store and lib
  logic) and curl (server behaviour) cover the logic.
- What was _not_ verified and why.

Never claim something works if it has not been run. "Type-check is clean" and "this
renders correctly" are different claims — only make the one you actually checked.

---

## How we work

The per-step routine on top of the four phases. Where a rule already lives elsewhere in
this file it is referenced, not repeated.

**Plan.** Every step starts with a written plan, which produces no file edits (Phase 1–2
above). Plans are short: only facts not already in CLAUDE.md or the handoff's verified
contract, the open questions, the files touched, and an estimate. Don't re-curl or re-read
server code that is already documented, unless the step depends on something undocumented.

**Commits.** One commit per step by default. Split a step into a/b only when the plan
estimate is over ~400 code lines.

**UI-only batches.** A UI-only item changes layout, copy and tokens only: no store, `api/`,
`lib/enums.ts` or other logic change. Several UI-only screens can share one plan (still
approved before building) and are built as one step and one commit; Mahmoud's phone check
before the commit is the stop point. If a batch turns out to need logic, that part becomes
a logic item. Logic items keep the full flow: plan → OK → build → stop before committing.

**Approval.** The plan waits for approval ("Then stop. Wait for confirmation", Phase 2).
Build only what was approved ("Build exactly what was confirmed in Phase 2", Phase 3).

**Estimate and deviations.**

- The estimate is the sum of the itemised file figures, in prettier lines.
- Stop only if the code goes more than 50% over the estimate.
- Any deviation from the approved plan gets a heads-up before it is built, not after.

**Stop points.** Don't stop between routine steps. The only stop points are a deviation
(heads-up before building it), the stop rule, a blocker, and before committing.

**Verification.**

- Jest for store and lib logic; curl for server behaviour.
- No adb UI automation, screenshots or uiautomator. Instead, the report ends with a phone
  checklist of at most 5 flows for Mahmoud to tap through himself.

**Report.**

- The checks, failures, deviations, and the diff stat (files and line counts). Full file
  contents only when asked.
- Stop before committing. Docs are updated in the same commit as the code they describe.

**Scope.**

- No polish that wasn't asked for (Phase 3: "No opportunistic refactors", "No 'while I
  was in there' fixes").
- No branch changes unless asked.
- No new library without asking (Structure: "No new library without asking first").

**Server.** Read-only from here, and client development runs it against `fixify_verify`,
never live `fixify`. The database name is overridden with a shell env var, and the server's
`.env` is never edited (Server contract: "The server repo is read-only from here" and "Client
development runs the server against `fixify_verify`").

**Editing.** Edit code with the Edit tool. New files use Write. Never edit source with
sed, cat, heredoc or Python scripts: a scripted replace corrupted `LoginScreen.tsx` in
C0-3.

---

## When to stop and ask

Stopping is the correct behaviour, not a failure. Stop and ask when:

- A design value has no matching token in `theme.ts`.
- A screen needs a component that does not exist in `src/components/ui/`.
- Two reasonable interpretations of the request exist.
- The task appears to require something in the out-of-scope list.
- A fix would require changing a file outside the stated scope.
- Something in the codebase contradicts these rules and you are unsure which wins.
- An endpoint does not return what the screen needs. Do not paper over it with a second
  request, a client-side join, or invented data — say what is missing.

Do not resolve ambiguity by picking the more likely option and proceeding. Do not inline a
missing component "temporarily." Do not invent a token to make a value fit.

Ask focused questions with the options laid out, not open-ended ones.

---

## Server contract

What the client needs to know about the API. Server-side rules live in the server repo's
`CLAUDE.md` — do not restate or reason about them here.

- **The server repo is read-only from here.** Before typing any endpoint, read
  `../fixify-server/CLAUDE.md` and its `src/routes/*.schema.ts`. Never edit the server
  repo; if the client needs a server change, stop and say so.
- **Client development runs the server against `fixify_verify`, never live `fixify`.**
  In `../fixify-server`: `DB_NAME=fixify_verify npm run dev` (dotenv never overrides a
  variable already set in the shell, so `.env` is not edited).
- **No `/api` prefix.** Routes are mounted at the root (`/auth`, `/users`, …).
- **Errors are `{ error: { code, message } }`.** Every 401 on an authenticated call goes
  to `AuthStore.handleUnauthorized` and signs the user out.

- **The server is the source of truth for state.** Never optimistically render a status
  change. Send the action, wait, render what comes back. A booking that appears accepted
  and then reverts is worse than a spinner.
- **Status transitions can legitimately fail.** The server validates against persisted
  state, so a stale screen can send an invalid transition. Surface the error and refetch;
  do not retry.
- **Accepting a quote can return a conflict.** Booking doesn't reserve the slot; accepting
  the quote does, and someone else may have taken it since. On a 409, show a clear message
  and refetch the request. This is an expected path, not an edge case.
- **Prices are exact decimals, delivered as strings.** Never parse a price into a float,
  never do arithmetic on it in the client. Format for display only.
- **Domain constants live in `src/lib/enums.ts`.** Every server vocabulary the client uses
  (request status, price status, visit status, event types, sort values, …) is an `as const`
  object with a derived union, e.g.
  `export type RequestStatus = (typeof REQUEST_STATUS)[keyof typeof REQUEST_STATUS]`. No
  TypeScript `enum`: server JSON is plain strings, and an enum would need a cast at the API
  boundary. Values match the server exactly, and each cites the server constant it copies
  (`src/constants/*.ts`, or `schema.sql` where none exists). Code compares against the
  constant, never a string literal. An unrecognised value is a bug to surface, not a value to
  render raw. Applies from C1-7 on.
- **Every `api/` type cites the server `file:line` it mirrors.** Request bodies and query
  types cite `src/routes/*.schema.ts`; response types cite the controller or model that
  shapes them. Re-check a type whenever its source changes, and fix an `api/` file's older
  citations when that file is touched.

### Times and dates

Timestamps arrive as "YYYY-MM-DDTHH:mm:ss.SSS" — no Z, no offset.
They are Beirut wall-clock times and genuinely carry no offset.
Parse and format as local wall-clock. Never pass one through a
UTC conversion, and never call toISOString() on one. Never parse one with
`new Date(string)`, which applies the device's zone.

Every timestamp in this app is a wall-clock time in Lebanon. The server stores
`DATETIME(3)` with no timezone attached.

- Do not convert to UTC. Do not call `toISOString()` on a slot, visit, or appointment
  time. Send and receive the same wall-clock string the server stores.
- Format for display with the device locale, but never shift the underlying value.
- A booking that renders two or three hours off is this rule being broken.

### Staying up to date

There is no websocket layer and there will not be one. A screen learns about changes by:

1. Refetching on focus.
2. Pull-to-refresh where the user expects it.

There is no push. The notification feed refetches on focus and pull-to-refresh like every
other screen.

Do not write a polling interval. Do not add a retry layer. If a screen genuinely needs
faster updates than this, stop and ask.

**The one sanctioned exception is AI intake analysis.** While an analysis is pending, the
store that owns it polls its status every 2 s, only while that screen is focused, and stops
at the first result that isn't pending. If 60 s pass without a result, polling stops and
the screen shows the failed state, the same as `aiStatus = failed` (AI plan §2.6). No other
screen polls; a new case needs its own decision recorded here first.

---

## AI intake in the UI

Analysis runs server-side on the intake session when the customer asks for a diagnosis,
before any request exists, so the customer's flow has a genuine pending state. Treat it as
a first-class state, not a spinner over nothing.

- **Analyzing** — show progress and "usually takes 10–20 seconds". This pause is part of
  the experience.
- **Done** — render the suspected problem, confidence, explanation and suggested trade.
  There are no tags. The customer may change the trade, and confirms urgency at booking;
  nothing else is editable. Booking from the session sends only the trade, urgency,
  address, provider and slot. The AI proposes, the customer confirms.
- **Failed** — the request is still valid. Show the customer's own description, let them
  pick a category manually. Never block submission or show an error screen.

Never present an AI suggestion as a settled fact. Confidence is displayed, not hidden.

---

## Photos

- Use the Expo image picker. Cap the count and compress on the phone before upload: long
  edge about 1280 px, JPEG quality about 80%.
- A message's photos upload in one multipart request with its text, and `fetch` reports no
  upload progress, so a sending message shows one sending state, not per-photo progress.
  Photos can be removed until it is sent.
- A failed photo upload must not lose the request being composed.

---

## Contact, calendar and notifications

- Contact with the provider is a Call button that opens the phone dialer. There is no chat.
- "Add to calendar" appears only once the job is `scheduled`.
- Marking notifications read sends the `at` of the newest notification shown, unchanged.

---

## Styling rules

- Never hardcode a color, spacing value, font size, weight, or radius. Import from
  `src/theme/theme.ts`.
- If a design value has no matching token, **stop and ask**. Do not add a token yourself.
- Colors are typed as `ColorPath`, never `string`. Resolve them through the theme's
  resolver, never by splitting the path string inline.
- `StyleSheet.create` at the bottom of the file. No inline style objects except for
  genuinely dynamic values.
- Flexbox and `gap` only. No `position: absolute` unless elements actually overlap.
- Screen-level stylesheets contain layout only — padding, gap, alignment, flex. If a
  color or font size appears in a screen's stylesheet, something leaked past the
  primitives.
- Primitives do not accept an arbitrary `style` prop. Anything not covered by `variant`,
  `color`, or `align` does not belong on the component.
- Status colors are tokens, mapped in one place. A status badge that hardcodes green for
  completed is a leak.

---

## Component rules

- Before creating any component, list what already exists in `src/components/ui/` and say
  what you found. Reuse before creating.
- Primitives live in `src/components/ui/`. They are presentational, take props only, and
  never import a store.
- Screen-specific composition lives with the screen, not in `ui/`.
- Every component has a typed props interface. No `any`, no implicit props, no untyped
  spread.
- Never import from Expo template scaffolding (`ThemedText`, `ThemedView`, template
  `Colors`, `collapsible`). All UI comes from `src/components/ui/`. If something is
  missing, stop and say so.
- Build order is bottom-up. A component may only depend on primitives that already exist.
- Keyboard handling lives only in `ui/FormScrollView` and the intake chat composer. Screens never
  handle the keyboard themselves: no `KeyboardAvoidingView`, `keyboardVerticalOffset`, `Keyboard`
  listeners or manual insets in a screen.

**The quote card is one component, used twice** — for the initial quote and for a revised
mid-job quote. Do not build a second one. The difference is a reason string and a photo.

**The timeline renders unknown event types gracefully.** New event types will arrive
without the client changing. An unrecognised type renders as a generic entry with its
timestamp, never as a crash or a blank row.

---

## MobX rules

- All state, business logic, and side effects live in stores. Components are display-only.
- No `useState` in screens. If a screen has local state, it belongs in a store or it is a
  sign the component boundary is wrong.
- Screens consume stores via `observer`. Stores live in `src/stores/`.
- Derived data is a MobX `computed` in the store. Don't recompute it in components or JSX.
- `runInAction` only after an `await` boundary. Not for synchronous mutations.
- Presentational components in `src/components/ui/` never touch stores.
- Loading and error state for a request live in the store that owns the data, not in the
  screen.
- Every user-scoped store resets on sign-out: its module registers its reset with
  `authStore.onSignOut(...)`, which runs on logout and on every 401.
- Every list or parameterised load uses a sequence guard
  (`const seq = ++this.loadSeq; … if (seq !== this.loadSeq) return;`) so an older response
  can't overwrite a newer one.

### Memoization

The React Compiler is on (`app.json` `experiments.reactCompiler`), so components and
hooks are already memoized. Manual memoization is only for these cases, and only where it
is measurably needed:

- `React.memo` only for `FlatList` item components.
- `useCallback` / `useMemo` only for values passed to a memoized child or used as effect
  dependencies (e.g. the callback given to `useFocusEffect`). Never by default.

---

## Wrapper rule

External systems, cross-cutting concerns, and singletons always get a dedicated wrapper.
Apply the "what if ten files do this?" test:

- API calls go through a single client. Screens never call `fetch` or `axios` directly.
- Token storage goes through one module. Nothing else imports the storage library.
- Date formatting, validation, and error mapping are centralised, not repeated.
- Push notification registration and handling live in one module.
- Price formatting lives in one place.

---

## Routing

Expo Router is file-based under `src/app/`. A layout file must render a router navigator
(`Stack`, `Tabs`), not a hand-rolled component — otherwise routes resolve but never
render, silently.

```
src/app/
  _layout.tsx          Stack (root) — every group behind a Stack.Protected guard
  session-error.tsx    guard: AuthStore.restoreError (stored session, server unreachable)
  (onboarding)/        guard: !OnboardingStore.hasCompletedOnboarding
    _layout.tsx        Stack
    welcome.tsx
    step-1.tsx
    step-2.tsx
    step-3.tsx
  login.tsx            guard: onboarded && AuthStore.isSignedOut — auth entry
  login-email.tsx      same guard — email/password form
  signup.tsx           same guard
  signup-trades.tsx    same guard — provider signup, step 2
  (customer)/          guard: AuthStore.isCustomer
    _layout.tsx        Stack (native header for screens pushed over the tabs)
    (tabs)/
      _layout.tsx      Tabs — Home, Jobs, Account
      index.tsx        "/" — customer home: district, trades
      jobs.tsx         "/jobs" — the customer's jobs, newest first
      account.tsx      "/account" — name, email, phone, log out
    district.tsx       "/district" — district picker
    providers/
      index.tsx        "/providers?categoryId=" — provider list for one trade
                       (+ intakeSessionId, durationMinutes when booking from a session)
      [id].tsx         "/providers/<id>?categoryId=" — provider profile, slots, call
                       (same session params; + retimeJobId to pick a new time for a job
                       whose time was taken on accept)
    book.tsx           "/book" — book the time chosen on a profile
    intake.tsx         "/intake" — describe the problem in text and photos
    jobs/
      [id].tsx         "/jobs/<id>" — one job: status, visits, the provider's photos,
                       quote, call, cancel, leave a review once completed
    review/
      [id].tsx         "/review/<id>" — the customer's review of one job: stars, comment
  (provider)/          guard: AuthStore.isProvider
    _layout.tsx        Stack (native header for pushed screens)
    dashboard.tsx      "/dashboard" — provider inbox: pause or resume new jobs; working
                       hours; their jobs, newest first; their reviews; log out
    reviews.tsx        "/reviews" — the provider's own rating and most recent reviews
    hours.tsx          "/hours" — the provider's working hours (a form): the days they
                       work and one window for all of them
    hours-time.tsx     "/hours-time?field=start|end" — the list a working-hours time is
                       picked from, in 30-minute steps
    requests/
      [id].tsx         "/requests/<id>" — one job: the customer, the problem, the AI's
                       diagnosis, photos, visits, job photos (add before/after), price,
                       send a quote, decline, start, complete, mark paid
    quote/
      [id].tsx         "/quote/<id>" — the provider's price for one job (a form): a
                       first quote, or a revised one mid-job with a reason
```

Parenthesised groups do not appear in the URL. Update this tree when routes change rather
than letting it drift again.

**Navigation between groups is owned by the guards.** When a guard flips (onboarding
completed, signed in, signed out, 401), the router leaves the screen that just became
unreachable on its own. Screens never `router.replace` after an auth or onboarding action.

**Role split.** The server's `user.isProvider` decides the group: `(customer)` or
`(provider)`. `OnboardingStore.role` is only the signup intent. Two groups cannot resolve
to the same path (Expo Router throws on conflicting patterns), so each role's screens need
distinct paths — the customer side owns `/`, `/jobs`, `/account`, `/district`, `/providers`,
`/book`, `/intake` and `/review`.

### Watch items

- Unexplained wrong landings, each seen once and not reproduced (2026-10-17): a fresh
  launch after `pm clear` opened `/login` instead of Welcome (C0-2, before `(onboarding)`
  had `initialRouteName`); and on the first launch after install, tapping "Looking for
  Tasker" opened signup instead of step-1 (C0-1).
- Duplicate requests after a timeout, accepted for the MVP (2026-10-18): `POST /requests`
  has no idempotency key and the server accepts identical requests. If a booking times out
  after the server created it, booking again creates a second request. The Book guard in
  `BookingFormStore.submit` only stops taps while a submit is in flight.

---

## Working from Figma

- Always name the specific node being matched. Never work from a whole page or file. A
  screen with no frame of its own (the provider side, Account) names the PNG it borrows
  from instead, and skips the diff table.
- Before writing a screen, state the spacing and type values being targeted, mapped to
  token names.
- If a Figma value has no token, list it. Do not hardcode it and do not invent a token.
- After building, produce a diff table (element / Figma value / code value / token match)
  rather than claiming a match.
- Fix drift by correcting the token or the primitive. Never by adding a magic number to a
  screen.

---

## Definition of done

A task is not done until all of these hold:

- [ ] It does only what was confirmed in Phase 2
- [ ] `npx tsc --noEmit` passes
- [ ] Lint and formatter pass
- [ ] No hardcoded colors, spacing, font sizes, or radii
- [ ] No new component that duplicates an existing one
- [ ] Loading, empty, and error states all handled on data-loading screens
- [ ] No optimistic rendering of a server-owned state change
- [ ] No timezone conversion applied to a slot or appointment time
- [ ] No `any`, no unused imports, no commented-out code left behind
- [ ] No `console.log` left in
- [ ] No temporary or debug code left in
- [ ] It was actually looked at, not just type-checked: Mahmoud's phone checklist (at most 5
      flows) for the UI, jest and curl for the logic
- [ ] What was not verified is stated explicitly

---

## Communication

- Short and direct. No preamble, no summarising what was just asked.
- Show the diff stat (files and line counts). Full file contents only when asked, including
  for large rewrites.
- When something is uncertain, say so. Do not present a guess as a fact.
- When a rule in this file conflicts with the request, name the conflict rather than
  silently choosing one.
- Explain the reasoning behind non-obvious choices. "Why this way" matters more than
  "here's the code."
- If a mistake is found, say what was wrong and why — not just the corrected version.

## Production standard

Fixify is built as a real application. Every change ships as written.

- No temporary code: no TEMP buttons, debug links, placeholder screens,
  commented-out alternatives, or console.log.
- No placeholder content: use real copy from the design. If data isn't
  available, stop and ask — don't invent inline mock records.
- No `any`, `@ts-ignore`, or disabled lint rules. Type problems are design
  problems to raise, not suppress.
- Every data-loading screen handles loading, empty, and error states.
- Every input has validation and a visible error state.
- No empty catch blocks or swallowed promises. Failures reach the user.
  Exception: `OnboardingStore`'s storage catches (`OnboardingStore.ts:31-39,44-48,53-55`)
  are deliberate. The in-memory state is already correct for the session; a failed write
  only means onboarding may show again on the next launch, and a failed read falls back to
  showing onboarding. No user data is lost and the server isn't involved. The same holds
  for `DistrictStore`'s storage catches (`DistrictStore.ts:47-53,84-87,93-96`): a failed
  read or write means the customer picks a district again; a failed removal on sign-out
  can leave that district pre-selected on the next launch. The same holds for
  `FontStore.load`'s catch (`FontStore.ts`): the fonts are bundled assets, so a failed load
  leaves the app in the system font, which the user can't act on; the store records
  `didFail` and the app opens anyway. This exception covers these catches only.
- Touchables have `accessibilityLabel` and `accessibilityRole`. Touch
  targets ≥ 44pt.

This is about finished code, not more machinery. Do not add analytics,
error-reporting SDKs, retry layers, single-use abstractions, or test suites
unless asked.

## Progress tracking

**Source of truth:** `PROGRESS.md` in this repo. Update it in the same commit as the step it describes.
If it disagrees with `git log`, git wins: fix the file and say so.

**Deadline:** demo on <DATE — fill in>. Weeks left: compute it in every status report.

### Phases (each has one goal; a phase is done when its goal works on the phone)

| Phase | Done when                                                                                                                             | Steps                   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| S     | Server API complete                                                                                                                   | done                    |
| C0    | Auth + app shell                                                                                                                      | done                    |
| C1    | A customer can describe a problem, get a diagnosis, book, track, and review, with the provider driven by API calls on `fixify_verify` | C1-1 … C1-9             |
| C2    | A provider can do their side in the app: working hours, quote, start/complete, mark paid, ratings                                     | defined when C1 is done |
| C3    | Job timeline + notification centre                                                                                                    | defined when C2 is done |
| D     | Demo-ready: release APK on the HTTPS API (no cleartext), app icon, `npm run smoke` passes, live `fixify` clean                        | from "Before the demo"  |

Only the current phase's steps are in scope. Anything else gets one line under **Later** in PROGRESS.md and is not built.

### Status report

Give it at the start of every session, after every commit, and when Mahmoud says "status".
At most 12 lines, every fact from `git log`, PROGRESS.md or file:line, never from memory:

    Phase: C1 — step C1-4 of 9 — <weeks> left to demo
    Done (last 3): C1-2a <hash>, C1-2b <hash>, C1-3 <hash>
    In progress: C1-4, open since <date / N sessions>, left: <what>
    Left in phase: C1-5 … C1-9
    Left overall: C2, C3, D (~<N> steps)
    Flags: none | <list>
    Next: <one step>

### Flags: raise them, don't fix them

- **Stalling:** a step open across more than 2 sessions; a plan on its second revision round;
  the estimate-overshoot rule triggered; the same bug attempted twice without a new hypothesis.
- **Drift:** work outside the current step; polish, refactors, or tests nobody asked for;
  UI not in the design or the server contract; starting phase N+1 work before phase N is done.
- **Growth:** a step heading past ~150 lines of code. Propose a split before building.

Each flag is one line with its evidence and a proposed fix: **cut, split, or move to Later**. Mahmoud decides.

### Next smallest step

Propose exactly one step, as the input to the Plan phase:

- the smallest change that can be committed and tried on the phone on its own
- finish an open step before starting a new one
- a working end-to-end path with plain UI beats a polished part
- target ≤ ~150 prettier lines of code

Format: **name** · what the user can do after it that they couldn't before · files · estimate (code / tests) · out of scope.

## Design skill

- The mobile-taste skills in .claude/skills guide visual design only.
- Stack overrides: plain StyleSheet + our theme tokens; our ui/ components.
  No NativeWind, React Native Reusables, Reanimated, Tamagui or Paper.
- No new library without asking (existing rule). If the skill recommends one,
  propose it as a decision; don't install it.
- Plan → confirm → apply still applies to every design change.
