---
target: customer job screen
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:C:\\Users\\user\\Desktop\\fixify\\src\\app\\(customer)\\jobs\\[id].tsx"
target_fingerprint: "sha256:e43440add32732f15542754c8aba9b15b7a592e46a6d5b7313315c46dd94764a"
target_path: "C:\\Users\\user\\Desktop\\fixify\\src\\app\\(customer)\\jobs\\[id].tsx"
timestamp: 2026-11-06T19-00-15Z
slug: src-app-customer-jobs-id-tsx
---
Method: design review only (detector not applicable, native platform)

Target: customer job screen, src/screens/customer/JobScreen.tsx (route src/app/(customer)/jobs/[id].tsx), with QuoteCard, DetailRow, StatusBand, lib/jobStatus, stores/JobStore. Frame: "Scheduled appointments with tasker.png", Task Info.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Status band and in-flight buttons are honest and never optimistic; but the band says what, not what happens next, and the pull spinner fires on every focus refetch |
| 2 | Match System / Real World | 3 | Plain labels ("Quote to review", "Paid in cash"); "Asked for" + separate "Time" row reads like a form, not a booking |
| 3 | User Control and Freedom | 3 | Cancel confirms with "Keep job" as the safe default; back and pull-to-refresh work |
| 4 | Consistency and Standards | 3 | Visits invert DetailRow (the date sits in the muted label column); Notice's red danger box carries both failures and the neutral "Here's the latest" |
| 5 | Error Prevention | 3 | Actions are disabled while one is in flight; cancel is confirmed |
| 6 | Recognition Rather Than Recall | 2 | Quote card says "Accept to book this time" without restating the time; slot-taken message asks the customer to find Cancel and rebook from memory |
| 7 | Flexibility and Efficiency | 2 | One path only; acceptable for scope, but a slot-taken recovery has no shortcut back to the provider's slots |
| 8 | Aesthetic and Minimalist Design | 2 | Sections float ungrouped on the gray background; only the quote is a card; the one decision on the screen is not the most prominent thing |
| 9 | Error Recovery | 2 | Messages are plain and the job refetches, but the 409 slot-taken path is a dead end with the fix at the bottom of the page |
| 10 | Help and Documentation | 2 | Quote helper copy is good; no other guidance on what the customer should expect or do next |
| **Total** | | **25/40** | **Acceptable** |

## Design Specificity Verdict

LLM assessment: The structure is grounded in the product, not generic: a list of visits instead of one date, a price that is "Quote", "New price" or "Agreed price" from one card, "Paid in cash", and a status vocabulary worded for the customer. That is Fixify's domain model showing through, which is the right kind of specific. Where it goes generic is composition: a vertical stack of same-weight label/value rows on a gray page, with the decision (accept a quote) and the record (address, description) given equal weight. Against the frame, Task Info sits on white with dividers between groups and the price block is its own visible section; the code keeps the content order but loses the grouping.

Deterministic scan: not applicable (native platform).

## Overall Impression

Behaviourally this is one of the strongest screens in the app: nothing optimistic, every action refetches, the cancel flow is safe, the copy is human. Visually and in priority it reads like a record, not a job that may be waiting on the customer. Biggest opportunity: when a quote is waiting, make that the screen.

## What's Working

- Server-truth discipline is visible as UX: buttons show loading until the refetch settles, so the customer never sees a status that reverts.
- One QuoteCard covers first quote, revised price and agreed price, with copy that explains the consequence ("Accept the new price or keep the agreed one").
- Cancel is a quiet destructive link behind Android's own dialog, with "Keep job" as the dismiss default. Right weight for a rare, irreversible action.

## Priority Issues

**[P1] The quote decision is buried below the record**
- Why it matters: "Quote to review" is the only state where the customer must act, and the Accept/Decline buttons sit under the person, address, description and visits. On a phone with a long description they are below the fold; the status band announces a decision the screen doesn't show.
- Fix: when `canRespondToQuote`, render QuoteCard directly under the StatusBand, and restate what Accept commits to (the requested day and time) inside the card. Agreed price stays where it is.
- Suggested command: /impeccable layout

**[P1] Two text pairings fail the WCAG AA requirement in PRODUCT.md**
- Why it matters: DetailRow labels (`textMuted.subtle` #707D85 on `surface.background` #F5F7F9, 12 px) measure about 3.9:1; StatusBand's active tone (`secondary.dark` #578A00 on `secondary.tint` #F5FCE8, 12 px) about 4.0:1. Both need 4.5:1. DetailRow is on every row of this screen and the provider's; the green band is every live job.
- Fix: DetailRow label to `textMuted.default` (about 6:1 on the background). For the band, no existing green token passes except `secondary.darkest`, which loses the green; a darker green is a new token and needs your decision (CLAUDE.md: stop and ask).
- Suggested command: /impeccable audit

**[P1] Slot-taken (409) recovery is a dead end**
- Why it matters: CLAUDE.md calls this an expected path. The message says "Cancel this request and book another time", but Cancel is a link at the bottom of the page and nothing leads back to the provider's free slots. In a live demo this is the path most likely to strand the presenter.
- Fix: show the slot-taken message inside the quote card with one action that cancels (confirmed) and opens `/providers/<providerId>?categoryId=<categoryId>`. Both ids are already on RequestDetails, so no server change.
- Suggested command: /impeccable harden

**[P2] No grouping: the page is a flat stack on gray**
- Why it matters: who/what/when/where, the description, the visits and the payment row all share one visual weight and float on `surface.background`; "Paid in cash" sits alone between the quote and the actions. The eye has no anchor, and it departs from the frame's white Task Info block with section dividers.
- Fix: put Task Info, Job details and Visits in `ui/Card` sections (the primitive exists; QuoteCard already uses it), and move "Paid in cash" into the price card as its closing line.
- Suggested command: /impeccable layout

**[P2] Status says what, never what's next**
- Why it matters: "Waiting for a quote" doesn't say the provider acts next; "Booked" doesn't show the next visit beside it, so the customer scans the visits list to find when someone is coming.
- Fix: a one-line next step under the band, computed in `lib/jobStatus` (e.g. "The provider will send a price", "Next visit Tue 12 Nov, 10:00").
- Suggested command: /impeccable clarify

## Persona Red Flags

**Casey (distracted mobile user)**: Opens the job from a notification-free list between errands. Sees "Quote to review" in the band, then has to scroll past the address and description to reach Accept. Pull-to-refresh is fine, but the refresh spinner also fires on every return to the screen, which reads as "still loading" when the data is already there.

**Jordan (first-timer)**: Reads "Waiting for a quote" and doesn't know whether to call, wait or do something. Reads "Accept to book this time" and has to look up the page to find which time. After a slot-taken error, is told to cancel and rebook but given no button for either.

**Sam (accessibility-dependent)**: Every DetailRow label and the green status band fall below 4.5:1. TalkBack reads each DetailRow as two separate nodes ("Address", then the address) and the status band is not marked as a heading or announced on change. The red Notice is `role="alert"` even for "This job changed. Here's the latest.", so a neutral refresh is announced as an alert.

**Rana (Beirut homeowner, leaking sink; project persona from PRODUCT.md)**: Booked from the diagnosis, now wants to confirm the plumber has the right picture before accepting a price. The job screen shows her written description but not the photos or the AI's read she saw at intake (`intakeSessionId` is on the request). She can't tell what the price is for without going back to memory.

## Minor Observations

- The pull spinner is bound to `store.isLoading`, which is also true on every focus refetch and after every action, so it appears without a pull.
- Visits use DetailRow inverted: the date range (the important part) is in the muted 12 px label column, the status in the strong value column.
- "Asked for" and "Time" as two rows stay on screen after visits exist, so a scheduled job shows the requested time and the visit time with nothing saying which one is real.
- Header title is the generic "Job"; the trade ("Plumbing") would orient faster.
- "Urgency: Urgent" as a label/value row is weaker than a small tag next to the trade.
- Call stays visible on cancelled and declined jobs; fine for completed, questionable for "Declined by the provider".
- Completed jobs have no review entry yet (frame shows "Leave a review"); that is C1-9, not a defect of this step.

## Questions to Consider

- If a quote is waiting, should the screen be the quote, with the record collapsed below it?
- Does the customer need to see their own photos and the AI diagnosis here to accept a price with confidence?
- What would the screen say, in one sentence, about what happens next in each state?
