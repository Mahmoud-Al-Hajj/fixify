# UI research 3: a whole-app enhancement and the AI experience (2026-11-17)

Approved questions R1–R6 and R7 (the AI reads as generic and boring), asked 2026-11-17.
Each finding: source, what it recommends, how it maps to our tokens and primitives, the change
proposed, and its bucket (screen, primitive, new primitive, new token, store, library, server).
Nothing here is built; each step is planned and approved on its own.

## 0. What could not be verified

- Material 3's progress-indicator guidelines page renders by script; the fetch returned only
  its title. Nothing below cites M3 for progress.
- PAIR's Explainability + Trust chapter was read to about 82%; the points cited are from the
  part read.
- No primary research (NN/g, Baymard) was found on home-services apps' home screens or on
  provider profiles specifically; R1 and R2 rest on general homepage and ratings research
  plus our own audit. Vendor blogs with unsourced conversion figures were left out.
- Whether `expo-haptics` on SDK 57 exposes Android's `CONFIRM`/`REJECT` constants: not
  checked (R5 asks for the library first).

## R7 — the AI experience (asked first)

### What it is today

- The intake "chat" is one-sided. The customer writes; the AI never asks anything. Its only
  message is the diagnosis's `explanation`, inserted when the analysis finishes
  (fixify-server `src/libraries/intake-analysis.ts:150-154`), rendered as a plain grey
  start-side `ChatBubble` with no author.
- The same explanation is shown again in the `DiagnosisSection` card under it, so the result
  reads twice.
- Waiting is a card with "Looking at your problem…", "This usually takes 10–20 seconds." and a
  spinner (`DiagnosisCard.tsx`, view `pending`).
- Confidence is a `DetailRow` reading "Low", "Medium" or "High" (`lib/confidence.ts`), with no
  consequence attached.
- The empty intake is one line: "Tell us what's wrong. Photos help us understand the problem."
- `serviceType` (repair, installation, maintenance, inspection, other) arrives and is never
  shown.

### Findings

1. **The AI needs a visible author.** Cloudscape's generative-AI chat: give "a different
   visual representation for the author of each message" (an avatar or name); in a full-page
   chat, incoming messages on the inline start. Refer to the AI's replies as responses.
   <https://cloudscape.design/patterns/genai/generative-AI-chat/>
   - Maps to: `ChatBubble` (side `start` exists); an author row is a primitive change; the
     icon from `Icon` (Ionicons `sparkles-outline` exists in the set; to confirm in the plan).
   - Proposal AI1: start-side bubbles carry a small author row, the icon and "Fixify AI", and
     the result reads once: the bubble is the AI's reply in words; the card keeps the facts
     (title, confidence, trade, time, safety, parts, actions) without repeating the
     explanation. Bucket: primitive change (`ChatBubble` `author?`), screen.

2. **Starter suggestions teach a novice what to write.** NN/g: use-case suggestions sit in the
   tool for novice users; good suggestions are "contextually relevant … specific to the task";
   users ignore ones that are misplaced or useless.
   <https://www.nngroup.com/articles/prompt-suggestions/>
   Guided photo capture (CompanyCam, insurance claims): a wide shot for context, then a
   close-up of the damage.
   <https://companycam.com/resources/blog/how-to-photos-for-insurance-claims>
   - Maps to: `EmptyState` today; `Chip`/`ChipRow` for starters; `MetaRow` with icons for the
     two photo tips.
   - Proposal AI2: the empty intake becomes a short guide: what to include (where, since when,
     what you see or hear), two photo tips ("One photo of the whole area", "One close-up of the
     problem"), and three or four starter chips that put an opening line in the composer (never
     sent on tap). The starter copy is yours to approve. Bucket: screen (+ store action to set
     the draft).

3. **The wait should be in the conversation, with text, and honest.** Cloudscape loading
   states: during processing, the avatar's loading state and loading text in the chat bubble;
   "Pair loading indicators with visible loading text". Baymard: "If progress stalls, update
   the message rather than leaving users staring at a frozen interface"; avoid "fake or
   exaggerated progress".
   <https://cloudscape.design/patterns/genai/genai-loading-states/>,
   <https://baymard.com/blog/progress-indicator-ui-ux>
   PAIR: data sources "have to be part of your explanations".
   <https://pair.withgoogle.com/chapter/explainability-trust/>
   - Maps to: the pending card moves into a start-side AI bubble; `Skeleton` lines or the
     existing `Spinner`; the store already knows the session's messages and photos.
   - Proposal AI3: while pending, an AI bubble says what it is reading, from real counts
     ("Reading your 2 messages and 3 photos"), and after 25 seconds of polling the line changes
     to "Taking a little longer than usual". No fake stages. "Choose the trade myself" stays.
     Bucket: screen, store computed (`readingLine`, a stall flag from the poll's start time).

4. **Confidence must say what to do.** PAIR: for categorical confidence, "clearly indicate
   what action a user should take under each category"; N-best lists help when confidence is
   low; skip a display that doesn't change a decision.
   <https://pair.withgoogle.com/chapter/explainability-trust/>
   - Maps to: `lib/confidence` (a label per level today), `DetailRow`, `Notice`.
   - Proposal AI4: each level gets a line of guidance under the title instead of a bare row:
     high "Fairly sure. Your provider confirms on site."; medium "A likely cause. A close-up
     photo would help."; low "Not sure yet. Add a close-up or more detail, then diagnose
     again." The safety note moves to the top of the card when present (it matters most), the
     trade's icon (`lib/tradeIcons`) sits beside the suggested trade, and `serviceType` shows
     as a word ("Repair"). Copy yours to approve. Bucket: lib, screen (`DiagnosisSection` is
     shared: the provider's and the customer's job screens change too; their note line stays).
   - Not proposed: an N-best list of causes. The server returns one title; a list would be
     invented data.

5. **After an answer, offer the next moves as chips.** NN/g: follow-up suggestions sit "below
   the answer" and are the most useful kind. Cloudscape: up to five, structured, most likely
   first, under 72 characters; collect details first when confidence is low.
   <https://cloudscape.design/patterns/genai/follow-up-questions/>
   - Maps to: `ChipRow` under the result.
   - Proposal AI5: under the diagnosis, client-side support prompts that are real actions, not
     AI questions: "Add a close-up" (camera), "Add more detail" (focuses the composer), and on
     low confidence these lead before Find providers. Bucket: screen, store.
   - **Server ask, not proposed for the client:** questions the AI itself asks back (the model
     returning one or two clarifying questions with low confidence). It needs a prompt and
     schema change in `fixify-server`, which is read-only here. Say if you want it raised.
   - **Server ask:** a Helpful / Not helpful rating on a diagnosis (Cloudscape's feedback
     pattern) needs an endpoint. Not proposed.

6. **Haptic on the result** belongs to R5.

## R1 — what each Home leads with

- NN/g, homepage principles: the first screen is an elevator pitch; "if everything is
  emphasized, nothing stands out"; give the visual weight to 1–4 top tasks.
  <https://www.nngroup.com/articles/homepage-design-principles/>
  NN/g, defer secondary content on mobile: the first screen is "ruthlessly focused".
  <https://www.nngroup.com/articles/defer-secondary-content-for-mobile/>
- Today: customer Home is `HeroHeader`, a `Banner` (describe a problem), `UpNextCard` when a
  job needs attention, then "I need help with" and the trade grid. The provider home is a
  `HeaderBand` with today's summary, setup prompts or the paused notice, and the job tabs.
- Proposal H1 (customer): two top tasks, in this order: the job that needs you (`UpNextCard`,
  unchanged) and "Describe your problem" as the AI's entry, carrying AI1's identity and one
  line of what it does ("Photos and a few words; we'll suggest the trade"). The trade grid
  stays below as the second way in. Bucket: screen. Settles the Later line on the Jobs band:
  the band stays as the Jobs tab's title (no change).
- Proposal H2 (provider): a "Next visit" card above the tabs on a day with visits (the time,
  the customer, the address, open the job), as the customer's up-next. `JobsStore` has
  `visitsOn`; a provider `upNext` is a new computed. Bucket: store computed, screen.

## R2 — how customers judge a provider

- Baymard: users mistrust a high average with few ratings; always show the number of ratings
  next to the average. <https://baymard.com/blog/user-perception-of-product-ratings>
  Baymard: sort by rating should weigh the count.
  <https://baymard.com/blog/sort-by-customer-ratings>
  NN/g: the standard summary is the average, a histogram of each star's count, and filters;
  AI summaries supplement it. <https://www.nngroup.com/articles/ai-reviews/>
- Finding (a defect): the provider profile's header stat shows the average with no count
  (`ProviderProfileScreen.tsx:99-100`: "4.8 Rating"). `ProviderCard`'s `Rating` already shows
  "(12 reviews)".
- Proposal T1: the header stat reads "4.8 · 12 reviews" (the count beside the average); with no
  rating, the stat says "New on Fixify" instead of being left out. Bucket: screen.
- **Server asks, not proposed for the client:** a star histogram (the profile carries a limited
  list of reviews, `fixify-server src/models-db/reviews.ts:119-128`, so counting them would be
  wrong); jobs completed; the rating sort weighing the count.

## R3 — a job's progress at a glance

- Baymard, progress indicators: "a promise about what's happened and what's coming"; steps
  must match the real process; don't rely on colour alone for done, current and upcoming;
  "Step X of Y" suits mobile. <https://baymard.com/blog/progress-indicator-ui-ux>
- Order trackers: a check for done, a filled mark for current, grey for ahead, short labels.
  <https://www.uxpin.com/studio/blog/design-progress-trackers/>
- Today: the `StatusBand` word, the next-step card and, lower down, the timeline.
- Proposal P1: a four-step line under the status on both job screens: Requested, Booked, In
  progress, Done, each with its label, a check on the steps passed and the current one
  filled; spoken as "Step 2 of 4, Booked". Rejected and cancelled show no steps, only the band
  (they are ends, not stages). The quote state is not a step (CLAUDE.md: no "quoted" status).
  Bucket: new primitive (`ui/StatusSteps`: `steps: string[]`, `current: number`), the status →
  step map in `lib/jobStatus`. `ProgressSteps` (signup's dots) has no labels, so it doesn't fit.

## R4 — better photos and descriptions

Folded into AI2 (the guide and photo tips) and AI5 ("Add a close-up").

## R5 — haptics

- Android haptics principles: "less is more"; confirm a state change after a user action;
  prefer `HapticFeedbackConstants`; stronger for important events ("submitting a form") than a
  toggle; the same effect for similar actions; never buzzy one-shot vibrations.
  <https://developer.android.com/develop/ui/views/haptics/haptics-principles>
- Proposal HX: if you approve `expo-haptics` (a library, a native module: it needs a new EAS
  build), one wrapper `lib/haptics` and four moments, all after the server confirmed: quote
  accepted, job completed, marked paid, diagnosis arrived. No haptics on taps, chips or
  scrolling. Bucket: library (your call).

## R6 — WCAG 2.2 beyond UP1

- 2.5.7 Dragging movements: a dragging function needs a single-pointer alternative unless the
  drag is essential; the W3C example is a map with pan buttons.
  <https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html>
  - `ui/Sheet`'s drag to dismiss: a Close button exists (`Sheet.tsx:121`). Passes.
  - The map picker: placing the pin needs dragging, but the pin is optional and the required
    address is typed, so the booking is possible without dragging. Passes as built; pan
    buttons are not proposed.
- 2.5.8 Target size (24 × 24 minimum): our rule is 44, enforced in the primitives. No defect
  found.
- Proposal: none. R6 found nothing to fix.

## Ranked steps (proposed)

Biggest gain first. Estimates in prettier lines (code / tests).

| Step | What | Bucket | Estimate |
|---|---|---|---|
| AI1 | The AI as an author (icon and "Fixify AI" on its bubbles); the result read once | primitive change, screen | ~60 |
| AI4 | Confidence with what to do; safety note first; trade icon; service type | lib, shared screen | ~70 / 15 |
| AI3 | The wait as an AI bubble with real counts and a stall line | store, screen | ~70 / 30 |
| AI2 | The intake's empty state as a short guide with starter chips and photo tips | screen, store | ~80 / 10 |
| AI5 | Next-move chips under the result (Add a close-up, Add more detail) | screen, store | ~50 / 15 |
| P1 | Four-step progress on both job screens | new primitive, lib | ~110 / 20 |
| H1 | Customer Home: the AI entry as the second top task, under up-next | screen | ~60 |
| T1 | Profile header: the count beside the average; "New on Fixify" | screen | ~15 |
| H2 | Provider home: a next-visit card | store, screen | ~90 / 25 |
| HX | Haptics on four confirmed moments | library (ask) | ~40 |

## Decisions needed (Mahmoud)

1. Which steps, and their order.
2. AI copy: the author name ("Fixify AI"), the starter lines, the confidence lines, the stall
   line. Written in each step's plan for approval.
3. `expo-haptics` and an EAS build (HX), or cut.
4. Whether to raise the server asks: the AI asking clarifying questions back, a diagnosis
   rating, a star histogram and jobs completed.
