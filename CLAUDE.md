# Fixify — Mobile Client

## What this project is

Fixify is a mobile marketplace that connects customers in Lebanon with local skilled
service providers (electricians, plumbers, appliance technicians). It replaces a
word-of-mouth market with a searchable, reputation-backed one.

It is a university capstone project (CSC 299, Haigazian University). The deliverable is a
tested, demonstrable MVP — not a production system. Scope discipline matters more than
feature count.

**Two roles, two interfaces:**

- **Customer** — browse providers by trade, view profiles and ratings, submit a service
  request, track it, review the provider once the job is done.
- **Provider** — manage trades offered, toggle availability, accept/reject incoming
  requests, mark jobs complete, view received reviews.

**The central domain rule:** every review is structurally tied to a completed job. A
review cannot exist without a request that reached `COMPLETED`, and each request is
reviewable at most once. This is enforced in the database, not only in application code.

**Request lifecycle:**

```
PENDING ──accept(P)──> ACCEPTED ──mark done(P)──> COMPLETED ──unlocks──> Review
   │                       │
   ├──reject(P)──> REJECTED│
   └──cancel(C)──> CANCELLED <──cancel(C or P)──┘
```

All transitions are validated server-side. The client never assumes a transition
succeeded.

**Explicitly out of scope.** Do not build, suggest, or scaffold these:

- Location or geospatial search
- Phone number verification / OTP / SMS codes
- Provider verification / document upload
- In-app pricing, payments, or quotes
- Availability scheduling or calendars
- Chat or messaging

If a task seems to require one of these, stop and say so.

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

Output: a short statement of what you found. Not a plan yet.

### Phase 2 — Plan

State what you intend to do before doing it.

- Which files you will create or modify, and what changes in each.
- For components: the full props interface, before any implementation.
- For screens: the specific spacing, typography, and color tokens you are targeting.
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

Do not resolve ambiguity by picking the more likely option and proceeding. Do not inline a
missing component "temporarily." Do not invent a token to make a value fit.

Ask focused questions with the options laid out, not open-ended ones.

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

---

## MobX rules

- All state, business logic, and side effects live in stores. Components are display-only.
- No `useState` in screens. If a screen has local state, it belongs in a store or it is a
  sign the component boundary is wrong.
- Screens consume stores via `observer`. Stores live in `src/stores/`.
- Computed values belong in the store, not in JSX.
- `runInAction` only after an `await` boundary. Not for synchronous mutations.
- Presentational components in `src/components/ui/` never touch stores.

---

## Wrapper rule

External systems, cross-cutting concerns, and singletons always get a dedicated wrapper.
Apply the "what if ten files do this?" test:

- API calls go through a single client. Screens never call `fetch` or `axios` directly.
- Token storage goes through one module. Nothing else imports the storage library.
- Date formatting, validation, and error mapping are centralised, not repeated.

---

## Routing

Expo Router is file-based under `src/app/`. A layout file must render a router navigator
(`Stack`, `Tabs`), not a hand-rolled component — otherwise routes resolve but never
render, silently.

```
src/app/
  _layout.tsx        Stack (root)
  (auth)/
    _layout.tsx
    login.tsx
    signup.tsx
  (tabs)/
    _layout.tsx      Tabs
    index.tsx
```

Parenthesised groups do not appear in the URL. Auth screens sit outside the tab group so
they render full-screen.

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

## Backend rules

- All request state transitions validate the current state server-side before writing. The
  client's claim about current state is never trusted.
- Parameterised SQL only. No string concatenation into queries, ever.
- Domain invariants are enforced by database constraints — foreign keys, unique
  constraints, check constraints — not by application code alone. The one-review-per-
  completed-request rule lives in the schema.
- Passwords are bcrypt-hashed. Plaintext passwords never appear in logs, responses, or
  error messages.
- JWTs are verified in middleware, not per-route.
- Every endpoint validates its input before touching the database.

---

## Definition of done

A task is not done until all of these hold:

- [ ] It does only what was confirmed in Phase 2
- [ ] `npx tsc --noEmit` passes
- [ ] Lint and formatter pass
- [ ] No hardcoded colors, spacing, font sizes, or radii
- [ ] No new component that duplicates an existing one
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
