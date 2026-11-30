# Fixify — Mobile Client

A mobile marketplace connecting customers in Lebanon with local electricians, plumbers and appliance technicians: a searchable, reputation-backed replacement for word of mouth. A university capstone (CSC 299, Haigazian University): the deliverable is a tested, demonstrable MVP, so scope discipline beats feature count.

- **Customer**: describe a problem with photos, see the AI's read on it, browse providers by trade, pick a time slot, accept or decline a quote, track the job through its visits and see it marked paid, review the provider once done.
- **Provider**: manage trades and callout rates, set weekly working hours, toggle availability, read job briefs, send quotes, start and complete jobs, mark a job paid (cash), view received reviews.

## Request lifecycle

```
PENDING ──accept quote(C)──> SCHEDULED ──start(P)──> IN_PROGRESS ──complete(P)──> COMPLETED
   │                              │                        │                          │
   ├──reject(P)──> REJECTED       │                        │                    unlocks Review
   └──cancel(C)──> CANCELLED <────┴────────────────────────┘
                                  cancel (C or P)
```

- Six statuses: `pending`, `scheduled`, `in_progress`, `completed`, `rejected`, `cancelled`.
- Quote state is a separate field (`none` → `proposed` → `accepted` | `declined`), because a revised quote happens while the job is `in_progress`. There is no "quoted" job status; never render one.
- Every review is tied to a request that reached `completed`, at most one per request, enforced in the database.
- The server validates every transition. The client never assumes one succeeded and never renders a state change before the server confirms it.
- Every cancel carries a reason from the caller's role list (note required with `other`). A `scheduled` job has a cancel window, from 3 h before its earliest open visit until that visit's end: inside it, only `other` with a note cancels (a late cancel), and no new time can be proposed. The client reads `cancelWindow` (`closesAt`, `reopensAt`) from the request and compares it with the clock; it never computes the window or keeps the 3 h itself, and still handles a 409 `CANCEL_WINDOW_CLOSED`. Details: `docs/server-contract.md`.

## Out of scope

Considered and rejected. Do not build, suggest, scaffold or reintroduce them as improvements; if a task seems to need one, stop and say so.

- A provider's area is one fixed district from `GET /districts`, the customer picks a district to search in; a booking address is free text plus an optional map pin and directions, for the provider's directions only (no search, sorting or distance by the pin)
- Marking a visit "en route"; an earnings view
- Phone verification, OTP, SMS codes; provider verification or document upload
- Payments, card entry, wallets (price is agreed in-app, settled in cash)
- Chat or messaging; real-time, websockets, live subscriptions, push
- Admin screens or an admin role

## Domain model

Five concepts; the UI misrepresents the product if they are conflated.

- **Request**: the job. Description, address, price, status. One booked from an intake session links to it. A **return visit** is a request linked (`returnOfRequestId`, `returnOf`) to the customer's job with the same provider and trade completed under 24 h earlier, quoted free or below that job's price because the work wasn't right.
- **Visit**: one time the provider shows up; a request has zero or more (rescheduling, follow-ups, multi-day work). A booking screen shows a list of visits, never a single date. A follow-up visit (added by the provider to a job in progress) is not a return visit (a new request); never merge the two.
- **Job event**: append-only record of every action. Renders as the progress timeline and doubles as the notification feed.
- **Intake session**: the problem described before any job exists. Its messages hold the customer's text and photos (customer photos exist only here), and it holds the AI diagnosis. The provider's job photos (before, after, extra) belong to the request (`/requests/:id/photos`) and both sides see them.
- **Review**: one per completed request.
- **Glossary**: **Trade** (UI copy) = **category** (code, API, database): `Category`, `categoryIds`, `CategoriesStore`, `GET /categories`.

## Stack and commands

React Native (Expo), TypeScript, MobX · Expo Router under `src/app/` · server: Express + TypeScript REST, MySQL 8 (InnoDB), self-built auth (bcrypt, JWT) · HTTP: `fetch` in `src/lib/apiClient.ts`. Android only, light theme only. No Tailwind, styled-components or UI component libraries; styling is `StyleSheet.create` on tokens from `src/theme/theme.ts`. **No new library without asking first.**

- Checks: `npx tsc --noEmit` · `npm run lint` · `npm run format:check` · `npm test` (jest)
- Server (read-only repo, never edited): in `../fixify-server`, `DB_NAME=fixify_verify npm run dev`. Never live `fixify`; the shell variable wins over dotenv, so `.env` is never edited. If the client needs a server change, stop and say so.

## Workflow

Every task runs four phases in order. Phases 1 and 2 produce no file edits.

1. **Explore.** Read the files you will change and what they import; list `src/components/ui/` before proposing a component; read the relevant store; for a design, name the Figma node; state an endpoint's exact response shape, never inferred from the screen's needs. Output: a short statement of what you found.
2. **Plan.** Short: only facts not already in CLAUDE.md or `docs/`, plus files touched and what changes in each, full props interfaces for components, targeted tokens for screens, named loading/empty/error states, assumptions and open questions, and an estimate (sum of per-file figures, in prettier lines). Don't re-curl or re-read documented server code unless the step depends on something undocumented. **Then stop and wait for confirmation.** A plan followed by code in the same turn skipped the gate and is wrong however good the code.
3. **Implement** exactly what was confirmed. No opportunistic refactors, no "while I was in there" fixes, no unasked polish, no branch changes. If the plan proves wrong, return to Phase 2. Any deviation gets a heads-up before it is built. Stop if the code runs more than 50% over the estimate.
4. **Verify.** Type-check and lint. Jest for store and lib logic, curl for server behaviour. For UI, a phone checklist of at most 5 flows for Mahmoud to tap through, plus the Figma node (or borrowed PNG) to compare against. No adb UI automation, screenshots or uiautomator for verification, except the Maestro flows in `.maestro/` (`npm run automation`: browse-only on live, a guard refuses taps that write) and `/demo-run` recordings. Say what was not verified and why; "type-check is clean" and "it renders correctly" are different claims.

- **Size and commits.** Target ≤ ~150 prettier lines per step; heading past it raises a Growth flag (propose a split; Mahmoud decides). One commit per step; a/b is the default only over ~400. Stop before committing. Docs change in the same commit as the code they describe.
- **UI-only batches.** A UI-only item changes layout, copy and tokens only (no store, `api/`, `lib/enums.ts` or other logic). Several can share one approved plan and become one step and one commit; Mahmoud's phone check before the commit is the stop point. Any part needing logic becomes a logic item with the full flow.
- **Stop points.** Only a deviation, the 50% rule, a blocker, and before committing. Don't stop between routine steps.
- **Editing.** Code changes use the Edit tool, new files use Write. Never sed, cat, heredoc or scripts on source.

## When to stop and ask

Stopping is correct, not a failure. Stop and ask (focused questions, options laid out) when: a design value has no token; a screen needs a component `ui/` lacks; two reasonable interpretations exist; the task touches the out-of-scope list; a fix needs a file outside the stated scope; the codebase contradicts these rules and the winner is unclear; or an endpoint doesn't return what the screen needs (no second request, client-side join or invented data — say what is missing). Never resolve ambiguity by picking the likelier option, never inline a missing component "temporarily", never invent a token.

## Server and state

- The server is the source of truth: send the action, wait, render what comes back. A booking that appears accepted and then reverts is worse than a spinner.
- A failed transition is surfaced and refetched, never retried. A 409 on accepting a quote is an expected path.
- Prices are decimal strings: never parsed to float, never computed on; format for display only, in one place.
- Server vocabularies are `as const` objects in `src/lib/enums.ts` (no TS `enum`); compare against the constant, never a literal.
- Every 401 goes to `AuthStore.handleUnauthorized`. Errors are `{ error: { code, message } }`.
- Store actions called from the UI never reject: every await is inside a try/catch that sets the store's error and never rethrows, or awaits another action that obeys this rule. Code before the try is synchronous and does no I/O (guards, field writes, pure helpers). A throw there is a bug and is meant to surface, not be caught as a user-facing error. This is why no-misused-promises runs with attributes: false.
- Screens update by refetch on focus and pull-to-refresh only. No polling (AI intake analysis is the one exception), no retry layer.
- Details: `docs/server-contract.md`.

## Times

Timestamps arrive as `YYYY-MM-DDTHH:mm:ss.SSS`, no Z or offset: Beirut wall-clock times stored as `DATETIME(3)`. Parse and format as local wall-clock; send back the same string. Never `new Date(string)`, never `toISOString()`, never a UTC conversion. Format with the device locale without shifting the value. A booking two or three hours off is this rule broken.

## Code rules

- **Layers.** `src/api/`: one file per server resource, types matching the server schema and controllers exactly; only these call `apiClient`. `src/stores/`: one MobX store per domain, owning its data, loading and error, calling `api/`. Screens and components call neither. `src/helpers/`: small MobX state pieces several stores hold (e.g. `PullState`); `lib/` stays plain logic with no MobX.
- **MobX.** All state, logic and side effects live in stores; screens are `observer`s with no `useState`. Derived data is a store `computed`, not recomputed in JSX. `runInAction` only after an `await`. Every user-scoped store registers its reset with `authStore.onSignOut(...)` (runs on logout and every 401). Every list or parameterised load has a sequence guard (`const seq = ++this.loadSeq; … if (seq !== this.loadSeq) return;`).
- **Memoization.** The React Compiler is on (`app.json` `experiments.reactCompiler`). Manual memoization only where measurably needed: `React.memo` only for `FlatList` items; `useCallback`/`useMemo` only for values passed to a memoized child or used as effect dependencies (e.g. the `useFocusEffect` callback).
- **Wrappers.** External systems, cross-cutting concerns and singletons get one wrapper ("what if ten files do this?"): one API client (no `fetch` elsewhere), one token-storage module, centralised date formatting, validation and error mapping, one price formatter.
- **Server references.** Cite fixify-server code by file and symbol (`src/libraries/quotes.ts acceptQuote`), never by line number: the server moves and line numbers rot.
- **Abstractions.** Make a component reusable when a second screen needs it, not before. No speculative abstractions, no base-screen frameworks.
- **Routing.** A layout renders a router navigator (`Stack`, `Tabs`), never a hand-rolled component, or routes resolve but silently never render. `Stack.Protected` guards own navigation between groups: screens never `router.replace` after an auth or onboarding action. `user.isProvider` picks `(customer)` or `(provider)`; `OnboardingStore.role` is only signup intent. Each role's screens need distinct paths.

## UI rules

- **UI/UX quality is the top priority.** When a choice is between "matches the rules" and "is clearly better for the user", raise it. Don't silently pick either.
- Screens import UI only from `src/components/ui/`, never a raw styled RN piece for something `ui/` covers, never Expo template scaffolding (`ThemedText`, `ThemedView`, template `Colors`, `collapsible`).
- `ui/` primitives are presentational, props only, never import a store, take no arbitrary `style` prop (only `variant`, `color`, `align`), have a typed props interface (no `any`, implicit props or untyped spread), and depend only on primitives that already exist (build bottom-up). Screen-specific composition lives with the screen.
- No hardcoded color, spacing, font size, weight or radius: tokens from `theme.ts` only. Colors are `ColorPath`, resolved through the theme's resolver, never by splitting the path. Status colors are tokens mapped in one place.
- `StyleSheet.create` at the bottom of the file; inline styles only for genuinely dynamic values. Flexbox and `gap`; `position: absolute` only when elements truly overlap. Screen stylesheets hold layout only (padding, gap, alignment, flex).
- Keyboard handling lives only in `ui/FormScrollView` and the intake chat composer: no `KeyboardAvoidingView`, `keyboardVerticalOffset`, `Keyboard` listeners or manual insets in a screen.
- Touchables have `accessibilityLabel` and `accessibilityRole`; touch targets ≥ 44pt.
- **Figma.** Name the specific node (a screen without a frame, such as the provider side or Account, names the PNG it borrows and skips the diff table). State the targeted spacing and type values as tokens before writing; list Figma values with no token. After building, give a diff table (element / Figma value / code value / token match). Fix drift in the token or primitive, never with a magic number.
- **Outside references** are allowed and encouraged:
  - Material 3 (primary, since the app targets Android), Apple HIG, WCAG 2.2, React Native and Expo docs, and established apps in the same category (booking, home services, marketplaces).
  - **Propose before researching.** In the plan phase, list:
    - the UX question (e.g. "how should a paused state surface on a dashboard?")
    - the sources you'd check and why
    - what decision the answer feeds
  - Research only after I approve, and only what answers that question.
  - **Report findings** as: source (link), what it recommends, how it maps to our existing tokens and primitives, and the change you propose.
  - Apply only findings that change the decision.
  - Borrow patterns, not designs: never copy another app's layout wholesale, its icons, illustrations, copy or branding.
- **Design skills** (`fixify-ui`, `react-native-best-practices`) and outside references guide visual and interaction design inside these rules.
  - A finding that needs a new token, a new primitive or a library is a decision for me: propose it, don't add or install it.
  - If a reference shows one of these rules makes the UX worse, say so and propose changing the rule. Don't work around it.
  - Plan → confirm → apply still holds.

## Done

Built as a real application; every change ships as written. Done means: only what Phase 2 confirmed · tsc, lint and prettier pass · no hardcoded style values · no duplicate component · loading, empty and error states on every data-loading screen · every input validated with a visible error · no optimistic server-owned state · no timezone shift · no `any`, `@ts-ignore`, disabled lint rule, unused import, commented-out code, `console.log`, TEMP button, debug link, placeholder screen or invented mock data (no real copy or data: stop and ask) · no empty catch or swallowed promise (exceptions: `docs/decisions.md`) · looked at, not just type-checked · what wasn't verified is stated. No analytics, error-reporting SDKs, retry layers, single-use abstractions or unasked test suites.

## Communication

Short and direct, no preamble. Report: checks, failures, deviations, diff stat (files and line counts); full file contents only when asked. Say when something is uncertain; never present a guess as fact. Name a conflict between these rules and a request instead of silently choosing. Explain the why behind non-obvious choices. When a mistake is found, say what was wrong and why.

## Progress

`PROGRESS.md` is the source of truth for phases, steps and the demo deadline; update it in the same commit as its step. If it disagrees with `git log`, git wins: fix it and say so. Only the current phase's steps are in scope; anything else gets one line under **Later** and is not built.

**Status report**: at session start, after every commit, and on "status". At most 12 lines, every fact from `git log`, PROGRESS.md or file:line, never memory:

    Phase: C1 — step C1-4 of 9 — <weeks> left to demo
    Done (last 3): C1-2a <hash>, C1-2b <hash>, C1-3 <hash>
    In progress: C1-4, open since <date / N sessions>, left: <what>
    Left in phase: C1-5 … C1-9
    Left overall: C2, C3, D (~<N> steps)
    Flags: none | <list>
    Next: <one step>

**Flags** (raise, don't fix; one line each with evidence and a proposed cut, split or move to Later; Mahmoud decides): **Stalling** (a step open over 2 sessions, a plan's second revision round, the 50% rule triggered, the same bug tried twice without a new hypothesis) · **Drift** (work outside the step, unasked polish/refactors/tests, UI not in the design or contract, phase N+1 work before phase N is done) · **Growth** (a step heading past ~150 lines).

**Next smallest step**: exactly one, the input to Plan. The smallest change committable and testable on the phone alone; finish open steps first; a working end-to-end path with plain UI beats a polished part. Format: **name** · what the user can do after it · files · estimate (code / tests) · out of scope.

## Before doing X, read Y

- Typing an endpoint, or touching `api/`, enums, intake/AI, photos, notifications, the quote card or the timeline → `docs/server-contract.md`, then `../fixify-server/CLAUDE.md` and its `src/routes/*.schema.ts`.
- Adding a library, writing a deliberate catch, or reconsidering a rejected option → `docs/decisions.md`.
- Touching onboarding/auth routing or booking submission → `docs/watch.md`.
- A UI step → the `fixify-ui` skill.
- A status report or choosing the next step → `PROGRESS.md`.
