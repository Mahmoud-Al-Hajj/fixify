# Server asks: cancelling, no-shows and missed visits (2026-11-27)

**Status (2026-11-30):** S5 is built and deployed, in a changed form (below); S6 holds as
written; S7 is not built; S8 is out of scope. The shipped contract is in
`docs/server-contract.md` ("Cancelling and the cancel window", "Rejecting a request", "Return
visits"). The client steps that need no server change are done (PROGRESS.md "Missed visits and
cancelling": M1, M2, CA1, CA2).

**M1/M2 still hold.** After a booked visit's scheduled end, both cancel and propose reopen (the
cancel window ends at `reopensAt`), so the missed-visit lines ("propose a new time or cancel")
stay true. Inside the window (3 h before the start until the end) they don't: there a cancel
needs reason `other` with a note, and no new time can be proposed.

**Why.** A booked visit that never started stayed "Running late" for ever (the 23 Nov Rana and
Elie job, four days on, with 3 proposed and 3 withdrawn times). Today a cancel carries no
reason, counts against no one, and a time can be proposed without limit
(`src/libraries/requests.ts cancelRequest` and `cancelSideEffects`,
`src/libraries/visits.ts proposeReschedule`).

**What large platforms do** (researched 2026-11-27): both sides may always cancel; the
platform changes the consequence, not the right. Fault decides who bears it, a no-show is its
own outcome rather than a quiet cancel, and a provider's cancellations show on their
reputation, leaving out customer no-shows.

- TaskRabbit: [cancellation policy](https://support.taskrabbit.com/hc/articles/46260411471899),
  [no-show](https://support.taskrabbit.com/hc/articles/30537448095373),
  [rescheduling](https://support.taskrabbit.com/hc/articles/35682381220621)
- Thumbtack: [order configurations](https://developers.thumbtack.com/docs/marketplace/orders/configurations)
- Urban Company: [cancellation and damage](https://urbancompany.helpsite.com/articles/125832-poor-service-cancellation-damage)
- Airbnb: [host cancellation penalties](https://www.airbnb.com/help/article/990/as-a-host-what-penalties-apply-if-i-cancel-a-reservation-for-a-stay)
- Uber: [acceptance and cancellation rates](https://www.uber.com/ec/en/blog/understanding-acceptance-and-cancellation-rates/)

Without payments, Fixify keeps both sides' right to cancel and makes each cancel say what it
costs (CA1, CA2), record why (S5), and count against the side at fault (S7). Ordered by value.

## S5: a reason on cancel and reject

**Done (server `3950124`, `7406219`, deployed 2026-11-30), differing from the draft below:**
- Cancel: the reason is **required** (no body is a 400), with the role lists drafted here; the
  note is at most **300** characters and required with `other`. A 3-hour cancel window on
  scheduled jobs came with it (supervisor's rule).
- Reject: a reason applies to **return visits only** (`not_related_to_my_work`,
  `cannot_come`, `other`); a normal reject takes no body and refuses a reason.
- `request_cancelled` details: `from`, `reason`, `note`, `late`; `request_rejected`: `reason`,
  `note`.

The original draft, kept for the record:

**Why.** Fault decides who bears a cancel, and the timeline should say what happened. Today
`POST /requests/:id/cancel` and `POST /requests/:id/reject` take no body.

**Contract.**
- Both take an optional body `{ reason?: string, note?: string }`. No body still works, so
  older clients keep working.
- `reason` is a code checked against the caller's role (400 `VALIDATION_ERROR` otherwise):
  - customer: `changed_plans`, `found_someone_else`, `provider_no_show`, `other`
  - provider: `cannot_make_it`, `customer_no_show`, `job_not_suitable`, `other`
- `note` is free text, trimmed, at most 200 characters, allowed with any reason.
- Both go in the `request_cancelled` / `request_rejected` event's details and in
  `PUBLIC_DETAILS`, so both parties see them in the timeline and the feed.
- No new status: a cancel with a reason is still `cancelled`.

**Client after.** A reason sheet before CA1's confirm; the timeline and the notification line
show the reason.

## S6: no automatic expiry for a booked visit; a no-show is a reason

**Why.** A booked visit whose window passed may still have happened (the provider forgot to
tap Start). Expiring it would erase real work.

**Contract.** None beyond S5: the server never cancels a `scheduled` request on its own. A
no-show is reported by the other side through S5's `provider_no_show` or `customer_no_show`.

**Client after.** M2's missed-visit answers gain "They didn't come" (customer) and "The
customer wasn't there" (provider), each leading to the cancel with that reason.

## S7: provider reliability on the profile

**Why.** A provider's cancellations should weigh on their reputation, as reviews do
(Airbnb, Uber), but not cancels the customer caused.

**Contract.** `GET /providers/:id` (`src/libraries/providers.ts getProviderProfile`) gains two
integers:
- `bookedCount`: requests of this provider that reached `scheduled`.
- `cancelledByProvider`: of those, the ones the provider cancelled, leaving out cancels with
  reason `customer_no_show`.

**Client after.** "Cancelled 1 of 12 booked jobs" on the profile, shown only from 3 bookings.

## S8: at most 3 proposals per visit

**Out of scope (2026-11-30).** Not built. The cancel window instead stops a new time being
proposed from 3 hours before the visit, which covers rescheduling to dodge a late cancel.

**Why.** The 23 Nov job had 3 times proposed and 3 withdrawn, with no end. TaskRabbit does
not let rescheduling be used to dodge a late cancel.

**Contract.** `proposeReschedule` (`src/libraries/visits.ts`) refuses a fourth proposal on the
same visit, counting open, withdrawn and declined ones: 409 with a distinct code
`PROPOSAL_LIMIT` ("This visit has been moved 3 times. Start it or cancel the job."). Then only
start or cancel remain.

**Client after.** The refusal shows through the existing time-error path; "Propose a new time"
hides once the limit is reached if the server exposes the count (otherwise the 409 is enough).

## Not taken

- Cancel fees and refunds: no payments.
- A free cancel window right after booking: it only matters with a fee.
- Account suspension: no admin.
- Disputes: no admin, no chat.
