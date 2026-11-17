# Server asks from UI pass 3 (2026-11-17)

Four changes in `fixify-server` that research doc 3 (`docs/ui-research-3-2026-11-17.md`)
found the client can't make honestly on its own. Each says why, the contract proposed,
and what the client would do once it is deployed. Nothing here is built in the client; each
becomes its own client step after the server change is on `fixify_verify` and live.
Ordered by value to the demo.

## S1 — the AI asks back when it isn't sure

**Why.** The intake reads as one-sided: the AI never asks anything (doc 3, R7). Cloudscape's
follow-up pattern: "for high-impact decisions or when confidence is low, collect details
first", at most five questions, structured, most likely first. The prompt already feeds
earlier AI notes back as "Earlier assistant note (previous analysis)"
(`src/libraries/ai/diagnosis-prompt.ts:132-139`), so a question asked in one analysis is
context for the next.

**Contract.**
- `diagnosisSchema` (`src/libraries/ai/diagnosis-schema.ts`) gains
  `questions: z.array(z.string().trim().min(1).max(72)).max(2)`: what the customer could
  answer or photograph to make the read surer. The prompt asks for them only at `low` or
  `medium` confidence, empty at `high`. `PROMPT_VERSION` 4 → 5; stored diagnoses without the
  field read as `[]` (`storedDiagnosisSchema`).
- The AI message written at the end of an analysis (`src/libraries/intake-analysis.ts:150-154`)
  stays the explanation; the questions travel in `diagnosis.questions` on
  `GET /intake-sessions/:id`.

**Client after.** `IntakeDiagnosis.questions`; under the result, each question as an action
chip that puts it in the composer as a quote to answer ("About: Is the water coming from the
pipe or the tap?"), ahead of "Add a close-up" and "Add more detail" (AI5). No new screen.

## S2 — Helpful / Not helpful on a diagnosis

**Why.** Cloudscape's generative-AI chat pairs each response with "Helpful" and "Not
helpful", always visible; it tells the team which reads miss, and tells the customer their
view counts.

**Contract.**
- `intake_sessions.ai_feedback ENUM('helpful','not_helpful') NULL`, one per session, for the
  latest diagnosis; cleared when a new analysis starts.
- `PUT /intake-sessions/:id/feedback` with `{ "feedback": "helpful" | "not_helpful" }`:
  the session's customer only; 409 `ANALYSIS_PENDING` while one runs; 200 `{ "feedback" }`.
- `GET /intake-sessions/:id` returns `aiFeedback`.

**Client after.** Two small buttons under the diagnosis card, the chosen one shown pressed
once the server confirms (never before), and "Thanks, that helps us improve." No comment box.

## S3 — a star breakdown on the provider profile

**Why.** NN/g: the standard review summary is the average, a histogram of each star's count,
and filters. The profile carries only the latest reviews (`listRecentReviewsForProvider`,
`src/models-db/reviews.ts:117-131`, with a limit), so counting them in the client would be
wrong.

**Contract.** `GET /providers/:id`'s `rating` gains `breakdown: { "5": n, "4": n, "3": n,
"2": n, "1": n }` (every key present, zeros included), from one `GROUP BY rv.rating` beside
`findRatingSummariesForProviders`. Search results keep the summary without it.

**Client after.** Five bars under `RatingSummary` (a new `ui/RatingBars`, existing tokens:
`progressHeight`, `primary.default`, `border.default`), each row read as "5 stars, 8 reviews".

## S4 — jobs completed

**Why.** A count of finished jobs is a trust signal that doesn't depend on customers writing
reviews (doc 3, R2); a provider with 30 jobs and 4 reviews reads differently from one with 4.

**Contract.** `ProviderSummary` gains `completedJobs: number` (requests with status
`completed` and this provider), on `GET /providers` and `GET /providers/:id`; one `COUNT`
grouped by provider, as the rating summaries.

**Client after.** A third `ProfileHeader` stat ("30" over "Jobs done") and, on
`ProviderCard`, "30 jobs" in the meta line when above zero.

## Not asked

- An N-best list of causes: one well-formed diagnosis is clearer for a customer than three
  guesses, and S1's questions cover the low-confidence case.
- Streaming the AI's reply: the analysis is a single structured result, not prose, and the
  wait is 10–20 seconds with an honest progress line (AI3).
