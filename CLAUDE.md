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
  by trade, pick a time slot, accept or decline a quote, track the job through its visits,
  review the provider once it is done.
- **Provider** — manage trades offered and callout rates, set weekly working hours, toggle
  availability, read job briefs, send quotes, mark en route, start and complete jobs, view
  received reviews and earnings.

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

- Location or geospatial search, maps, distance, or GPS (a provider's area is a plain
  text field and that is the whole feature)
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

**Request — the job.** Carries the description, photos, AI analysis, price, and status.

**Visit — one time the provider shows up.** A request has zero or more. This is what makes
rescheduling, follow-ups and multi-day work possible. A booking screen showing a single
date is wrong; it shows a list of visits.

**Job event — an append-only record of every action.** Renders as the vertical progress
timeline, and doubles as the notification feed.

**Request photo — `before`, `after`, or `extra`.** Before/after render side by side on a
completed job and feed the provider's work gallery.

**Review — one per completed request.**

---

## Stack

| Layer    | Choice                                     |
| -------- | ------------------------------------------ |
| Client   | React Native (Expo), TypeScript, MobX      |
| Routing  | Expo Router (file-based, under `src/app/`) |
| Server   | Express.js + TypeScript, REST              |
| Database | MySQL 8 (InnoDB)                           |
| Auth     | Self-built — bcrypt hashing, JWT sessions  |

No Tailwind. No styled-components. No UI component libraries. Styling is
`StyleSheet.create` driven by tokens from `src/theme/theme.ts`.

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
- One component or one screen per pass. Do not batch four components into one turn.

### Phase 4 — Verify

State how the change was checked.

- Type-check passes (`npx tsc --noEmit`).
- Lint passes.
- For UI: what to look at on screen, and which Figma node to compare against.
- What was _not_ verified and why.

Never claim something works if it has not been run. "Type-check is clean" and "this
renders correctly" are different claims — only make the one you actually checked.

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

- **The server is the source of truth for state.** Never optimistically render a status
  change. Send the action, wait, render what comes back. A booking that appears accepted
  and then reverts is worse than a spinner.
- **Status transitions can legitimately fail.** The server validates against persisted
  state, so a stale screen can send an invalid transition. Surface the error and refetch;
  do not retry.
- **Booking a slot can return a conflict.** Someone else may take a slot between the
  calendar loading and the customer tapping it. On conflict, show a clear message and
  refresh the slot list. This is an expected path, not an edge case.
- **Prices are exact decimals, delivered as strings.** Never parse a price into a float,
  never do arithmetic on it in the client. Format for display only.
- **Enum values come from the server's vocabulary.** Mirror them in one typed module. An
  unrecognised status is a bug to surface, not a value to render raw.

### Times and dates

Timestamps arrive as "YYYY-MM-DDTHH:mm:ss.SSS" — no Z, no offset.
They are Beirut wall-clock times and genuinely carry no offset.
Parse and format as local wall-clock. Never pass one through a
UTC conversion, and never call toISOString() on one.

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
3. Refetching after a push notification arrives.

Do not write a polling interval. Do not add a retry layer. If a screen genuinely needs
faster updates than this, stop and ask.

---

## AI intake in the UI

Analysis runs server-side after the request is created, so the customer's flow has a
genuine pending state. Treat it as a first-class state, not a spinner over nothing.

- **Analyzing** — show progress. This pause is part of the experience.
- **Done** — render the suspected problem, confidence, suggested category, service type,
  and tags. Every one of these is **editable**. The AI proposes, the customer confirms.
- **Failed** — the request is still valid. Show the customer's own description, let them
  pick a category manually. Never block submission or show an error screen.

Never present an AI suggestion as a settled fact. Confidence is displayed, not hidden.

---

## Photos

- Use the Expo image picker. Cap the count and compress before upload.
- Show per-photo upload progress and allow removal before submit.
- A failed photo upload must not lose the request being composed.
- Before/after render side by side on a completed job.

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
- Computed values belong in the store, not in JSX.
- `runInAction` only after an `await` boundary. Not for synchronous mutations.
- Presentational components in `src/components/ui/` never touch stores.
- Loading and error state for a request live in the store that owns the data, not in the
  screen.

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
  signup.tsx           same guard
  (customer)/          guard: AuthStore.isCustomer
    _layout.tsx        Stack
    index.tsx          "/" — customer home
  (provider)/          guard: AuthStore.isProvider
    _layout.tsx        Stack
    dashboard.tsx      "/dashboard" — provider home
```

Parenthesised groups do not appear in the URL. Update this tree when routes change rather
than letting it drift again.

**Navigation between groups is owned by the guards.** When a guard flips (onboarding
completed, signed in, signed out, 401), the router leaves the screen that just became
unreachable on its own. Screens never `router.replace` after an auth or onboarding action.

**Role split.** The server's `user.isProvider` decides the group: `(customer)` or
`(provider)`. `OnboardingStore.role` is only the signup intent. Two groups cannot resolve
to the same path (Expo Router throws on conflicting patterns), so each role's screens need
distinct paths — the customer side owns `/`.

---

## Working from Figma

- Always name the specific node being matched. Never work from a whole page or file.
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
- [ ] It runs and was actually looked at, not just type-checked
- [ ] What was not verified is stated explicitly

---

## Communication

- Short and direct. No preamble, no summarising what was just asked.
- Show diffs for small changes. Full file contents for large rewrites.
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
- Touchables have `accessibilityLabel` and `accessibilityRole`. Touch
  targets ≥ 44pt.

This is about finished code, not more machinery. Do not add analytics,
error-reporting SDKs, retry layers, single-use abstractions, or test suites
unless asked.
