---
name: fixify-ui
description: Make Fixify's React Native screens look finished and consistent without breaking the project's styling rules. Use this skill whenever a Fixify screen or component is built, restyled, reviewed or called plain, flat, ugly, unfinished, "could be way better", or "not like the design"; whenever a provider screen is built (there is no provider design, so it must borrow the customer look); and whenever a UI step is planned under src/screens or src/components/ui. Covers the design frames, the tokens and primitives, the standard screen layouts, and a review-and-improve workflow that ends in a CLAUDE.md-style plan.
---

# Fixify UI

Fixify's screens are correct but can look plain: loose text on a white page, one font size, no
color, no grouping. This skill makes them look like the designs in `../fixify-design/` while
staying inside the rules in `CLAUDE.md` (tokens only, primitives without style props, stop and
ask for anything missing). Polish here means **structure and hierarchy built from what the
design system already has**, not new colors or one-off values.

Read `references/design-system.md` before writing or reviewing a screen: it lists the design
frames, every token with its role, every `ui/` primitive and when to use it, and the standard
layouts. Re-read `theme.ts` and the primitive itself when a detail matters; the reference can
lag the code.

CLAUDE.md still governs everything: the four phases, the plan gate, "stop and ask", estimates
and the phone checklist. This skill adds the UI judgement; it doesn't replace the process.

## Two ways this skill is used

1. **Building a screen** (a new step): pick the layout from the reference, apply the polish
   moves below from the start, and name the design frame (or, with none, the customer frame
   you borrow from) in the plan.
2. **Reviewing or improving a screen** ("this looks plain", "the UI can be way better"): run
   the review workflow below and finish with a plan, not with edits.

## Review workflow

### 1. Name the source

Say which frame the screen should match: a Figma node if the API is available, otherwise the
PNG in `../fixify-design/` (values read from a PNG are estimates; say so). Look at the PNG with
the Read tool. A provider screen has no frame: name the customer frame whose structure fits
(a list → "Scheduled appointments with tasker.png", a profile/summary → "Tasker's Profile.png",
a home → "Home (1).png") and say you are borrowing it.

### 2. Read what exists

The screen file, the primitives it imports, and the store fields it renders. Note which
primitives it uses and which raw `View`/`Typography` stacks it builds by hand.

### 3. Audit

Go through the screen with the checklist below. For each problem, write one line: what is
wrong, what the design does, and the smallest fix.

**Plainness checklist** (most visual gain first):

- **Page and grouping.** Is content floating on white? Top-level and list screens use the gray
  page (`surface.background`) with white `Card variant="flat"` groups. Related rows belong in
  one card, not loose on the page.
- **A clear first thing.** One element should dominate: a header band, a profile header, a
  big price, the status. If everything is the same size and color, nothing is.
- **Type hierarchy.** At least three levels are visible: a screen or card title
  (`heading2`/`heading6Semibold`/`heading7Bold`), body (`bodyM`), and secondary text
  (`caption`/`bodyS` in a `textMuted.*` color). Labels are muted; values are `text.heading`.
- **Brand color where it means something.** `primary.default` for key figures and primary
  actions, `secondary.*` (green) for active/positive states, `primary.deep` for header bands.
  Color on a few things, not everything.
- **Icons on metadata.** Date, time, address, phone and trade rows get a `sm` `Icon` in
  `textMuted.subtle` before the text, as the job and provider cards do.
- **People have faces.** Wherever a person is named, an `Avatar` with initials sits beside the
  name.
- **Rhythm.** Page padding `spacing.lg`; gap between sections `spacing.lg`; between cards in
  a list `spacing.sm`; inside a card `spacing.sm`; icon to text `spacing.xs`. Mixed or tight
  spacing reads as unfinished.
- **Actions in reach.** The screen's main action is a full-width `Button`, at the bottom of
  the content or in a fixed footer (as on the provider profile), not a small link mid-page.
  Destructive actions are a `Link variant="destructive"` with `lib/confirm`.
- **States look designed too.** Loading, empty and error use `Spinner`, `EmptyState`,
  `ErrorState`, centred in the remaining space. An empty state that only says "nothing here"
  is a missed chance; the design pairs it with an icon and a next action.
- **The same thing looks the same everywhere.** Screen titles, headers, list padding and card
  styles match the sibling screens (compare with `JobsScreen`, `ProviderListScreen`).

**Rules check** (any hit is a defect, not a style choice): a color, size, radius or spacing
literal; a `style` prop on a primitive; colors or font sizes in a screen stylesheet; a raw
`Text`; a touchable without `accessibilityLabel`/`accessibilityRole` or under 44 pt; `useState`
in a screen; keyboard handling outside `FormScrollView` or the chat composer.

### 4. Sort the fixes by what they need

Each fix falls into exactly one bucket, and the bucket decides what happens next:

| Bucket | Example | What to do |
|---|---|---|
| Screen-only | wrap rows in a flat card, add icons, switch a variant | Plan it |
| Primitive change | `EmptyState` gains an optional icon and action | Plan it, with the new props, and list every screen it touches |
| New primitive | a generic header band for the provider home | Plan it with its full props interface; CLAUDE.md requires saying what exists first |
| New token | a tinted status background the theme lacks | **Stop and ask.** Never add the token yourself |
| New data | a count the store doesn't have | A `computed` in the store if derivable; if the server lacks it, say what is missing |
| Out of scope | chat, maps, payments, invoices | Drop it and say why |

### 5. Report and plan

Report, in this order:

1. **Source**: the frame you compared against.
2. **Diff table**: element / design value / code value / token match.
3. **Ranked fixes**: at most 8, each with its bucket and estimated lines, biggest visual gain
   per line first.
4. **The plan**: the top fixes that fit one step (~150 prettier lines), as CLAUDE.md's plan:
   files, props interfaces, tokens, estimate, open questions.

Then stop for approval. A review never edits files in the same turn.

## Provider screens

There is no provider design. Provider screens borrow the customer look so the two halves feel
like one app:

- Same gray page, flat cards, `StatusBand` and type scale as the customer lists.
- The provider's first screen is their home: give it a first thing to look at (a header with
  their name and a short summary), the way the customer Home has its blue band. If that needs
  a primitive that doesn't exist, plan it; don't hand-build a band in the screen.
- Reuse shared compositions in `src/screens/shared/` (e.g. `JobCard` with `role`) instead of
  copying customer components.
- Provider copy is in the provider's voice ("New request", "You declined"); the status words
  come only from `lib/jobStatus.ts`.

## What not to do

- Don't add colors, sizes or shadows that aren't tokens, even "just for this screen"; that is
  what makes an app look patched together, and CLAUDE.md forbids it.
- Don't reach for a UI library, gradients, blur or animation to fix plainness; hierarchy and
  grouping fix it.
- Don't restyle screens outside the step's scope while you're in there; list them under the
  report as follow-ups instead.
- Don't present PNG-estimated values as measured.
