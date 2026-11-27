# Progress

Where the project stands. Rules: CLAUDE.md "Progress tracking". If this file disagrees with
`git log`, git wins.

Finished rows (C1 steps, UI pass, finished Gaps rows, the 2026-11-07 handoff): `docs/progress-archive.md`
(not read at session start).

**Deadline:** the demo date of 2026-11-13 has passed; quality comes before time, and Mahmoud
sets the next date (2026-11-14). The original plan was: until 2026-11-13, in order: C1-7a, C1-7b, then C2 minimal (inbox,
job brief + reject, quote, start/complete). If time remains: C1-9, mark paid. 12 Nov is
reserved for D: release APK, icon, server smoke, pending phone checks. Everything else is
under **Later**. The APK on 12 Nov carries what is committed by then; Mahmoud calls the
deadline.

## Phases

| Phase | Done when | Status |
|---|---|---|
| S  | Server API complete | done — `fixify-server` `dev` at `04b8b07` (trust loopback proxy); deployed on an Oracle VM behind Caddy, `https://fixify-api.duckdns.org` (`Fixify-deploy.md`) |
| C0 | Auth + app shell | done — last step C0-4 `09686af` |
| C1 | A customer can describe a problem, get a diagnosis, book, track, and review, with the provider driven by API calls on `fixify_verify` | done — C1-1 … C1-7 and C1-9 committed; C1-8 cut to Later |
| C2 | A provider can do their side in the app: working hours, quote, start/complete, mark paid, ratings | minimal set done (C2-1 … C2-4): inbox, job brief + reject, quote, start/complete, mark paid |
| C3 | Job timeline + notification centre | done — timeline T1a–T1c, notifications N1; refetch on focus and pull only; T1c checked on the phone (2026-11-08) |
| D  | Before the demo: `npm run smoke` passes on the server, live `fixify` clean | in progress — production server up on HTTPS; D1 app icon done and the release APK build checked (final build 12 Nov); smoke passed on `fixify_verify` (2026-11-07, 65 steps); cleaning live `fixify` dropped |

## C2 steps (minimal, before the demo)

| Step | Status | Commit |
|---|---|---|
| C2-1 provider inbox on `/dashboard`, provider status labels, shared `JobCard` | done; checked on the phone (2026-11-07) | `5bcb48f` |
| C2-2a issue card and reject API, `ProviderJobStore` (job and brief loaded together) | done — jest, and the live issue-card shape on `fixify_verify` | `f9a5cfe` |
| C2-2b provider job screen: brief, diagnosis, photos, decline | done; checked on the phone (2026-11-07) | `fb94d88` |
| C2-3 send a quote: `quotePriceProblem`, `proposeQuote`, `QuoteFormStore`, the `/quote/<id>` form with the job and the AI's suggested parts, a Price section and a "Send a quote" footer on the job (built with the `fixify-cd` session, merged here) | done; checked on the phone (2026-11-07) | `7989765` |
| C2-4 start, complete, mark paid: the API calls, `confirmAction`, `ProviderJobStore` `start` / `complete` / `markPaid`, the job's footer button following the job (Send a quote, Start job, Mark as complete after a confirm, Mark as paid (cash)), "Paid in cash" with the date in the Price section | done — jest, and start → complete → mark paid with each early or repeated call refused, over the API on `fixify_verify`; checked on the phone (2026-11-07) | `7c874e1` |
| C2-5a `MyReviewsStore` (the provider's own rating and recent reviews from `GET /providers/:id`), `screens/shared/ReviewCard` taken out of the profile | done — jest, and the provider reading their own profile over the API on `fixify_verify` | `7a8f033` |
| C2-5b the `/reviews` screen (average, stars, cards, "most recent" note) and "Your reviews" on the provider home | done; checked on the phone (2026-11-07) | `e0011e3` |
| C2-6 revised quote mid-job: `reason` on `proposeQuote`, `revisionReason` on the job (server `305b1b3`), `canRevise` / `revisionSent`, the quote form's revision mode ("Why the price changed", "Send new price"), "Revise the price" and "New price sent" in the provider's Price section, the reason on the customer's revised quote card | done — jest, and the revision flow over the API on `fixify_verify`; checked on the phone (2026-11-07). Live needs server `305b1b3` deployed | `23d92f4` |
| C2-7 pause and resume new jobs: `updateOwnProvider` (`PATCH /providers/me`), `AvailabilityStore` (read from the provider's own profile, never optimistic), the availability card at the top of the provider home | done — jest, and pause → slots refused → resume over the API on `fixify_verify`; checked on the phone (2026-11-07) | `d06d216` |
| C2-8a job photos data layer: `PHOTO_KIND`, `listRequestPhotos` / `addRequestPhotos` (multipart) / `requestPhotoSource`, `JobPhotosStore` (pick, compress, one upload per batch, capped at 5 and at 30 per job), `ProviderJobStore.canAddPhotos` | done — jest, and an upload and list over the API on `fixify_verify` | `d06d216` |
| C2-8b `ui/PhotoGrid` (from `ChatBubble`), `screens/shared/JobPhotoGroups`, `choosePhotoSource` in `lib/confirm`, a Photos section on the provider's job (Add before / Add after, camera or library) and on the customer's job (read-only) | done; checked on the phone (2026-11-07) | `d06d216` |

## D steps (before the demo)

| Step | Status | Commit |
|---|---|---|
| D-P1 profile fixes (approved 2026-11-07): `ProfileHeader` and `HeaderBand` stats wrap at a large font scale; on the public profile, the searched trade's rate in brand blue, a long trade name wraps, the Call error as a `Notice` | built; checked on the phone (2026-11-08) | `21a67a0` |
| D-C1 customer Account, direction "C · Personal hub": no band, the name in `display` (30/800, `Inter_800ExtraBold` loaded) beside a filled `xlm` 56 `Avatar`, "Details" (`overline`, 13/700 in capitals) over one `ui/ListGroup` of `ui/ListRow`s (email, phone, search district opening the picker), Log out in its own group behind `lib/confirm` ("Log out?", Log out / Stay); `listRowMinHeight` 56; rows ripple in `surface.subtle` | done; Mahmoud: matches "C · Now" on the phone (2026-11-07) | `f2a6ff0` |
| D-C2 customer tab bar to "C · Now": white bar with a hairline above, icon over label, the chosen tab in brand blue with a `tabIndicator` 64×32 `primary.tint` pill that grows in while the old one fades (reanimated, `lib/motion` `TAB_INDICATOR`, instant with reduce motion), the rest `textMuted.default`, a ripple per tab; `tabBarItem` removed. The Account district row shows the district over "Search district", as in the PNG | built; checked on the phone (2026-11-08) | `3a4bbf3` |
| D-P2 the provider's own profile to "P2 · Pro badge" (one commit, approved 2026-11-07): `AvailabilityStore.profile` (set by load and save, cleared on sign-out); `screens/shared/confirmLogout`; `/profile` ("Your profile", `ProviderAccountScreen`): a `ui/BrandCard` ("Fixify profile" overline, a `ui/StatusStamp` Open for jobs / Closed from the saved value, a rounded `inverse` 56 `Avatar`, the name in `display`, the area, the trades as `ui/Tag`s, then Rating / Reviews / Experience with "New" and "<1 yr"), a non-optimistic `ui/SwitchRow` "Taking new jobs" (disabled while saving, a `Notice` on failure), About when set, email and phone, Log out behind the confirm; letter-spaced overlines; "Your profile" replaces Log out on the home. Not built: the preview row and the decorative ring. The "Rates" section is built in D-P3 | built; checked on the phone (2026-11-08) | `c03db77` |
| D-P3 provider Account and Home, from the 2026-11-08 critique (UI-only, approved): "Rates" after the switch row as a `ui/ListGroup` of `ui/ListRow`s (trade icon, trade, `value` "from $25.00" via `formatPrice`; "No rate set" as the supporting line for a null rate; no rate editing); `ListRow` gets an optional `value`; Home's availability card and its Pause button become a `PausedNotice`, shown only while paused (a "Closed" `StatusStamp`, "Customers can't book you", a chevron to `/profile`), nothing while taking jobs; the switch lives only on the profile | built; checked on the phone (2026-11-08) | `ddfeefd` |
| D-P4 provider tab bar (approved 2026-11-08): `(provider)/(tabs)` with Jobs (`/dashboard`), Reviews (`/reviews`), Account (`/profile`) through `ui/PillTabBar`; the customer's tab-bar adapter extracted to `screens/shared/RoleTabBar` and used by both roles; the native headers on Reviews and Account are gone (Reviews has an in-screen `heading4` "Your reviews", Account leads with the brand card); Working hours moves from Home to an Account row (with `authStore.error` as a `Notice`); the Reviews and Profile buttons leave Home; the Home paused card uses `router.navigate('/profile')` | built; checked on the phone (2026-11-08) | `ddfeefd` |

## Gaps (approved 2026-11-08, in this order)

Server features the app didn't use. If G4 or later isn't done by the evening of 11 Nov, it
moves to Later; 12 Nov stays the APK.

| Step | Status | Commit |
|---|---|---|
| C15-1 `JobStore` computeds: `isOpen(id)` replaces the "is this the open job?" check written on three screens; `quoteBusy` and `slotTakenMessage` leave the job screen; `retimeError` is now `otherActionError`, as the job screen uses it too; nothing visible changes | built; checked on the phone (2026-11-11) | see `git log` |
| C15-2 `JobsStore` `hasJobsFor(role)`: the role guard written on the customer's Jobs tab and the provider's home; nothing visible changes | built; checked on the phone (2026-11-11) | see `git log` |
| C15-3 `ProviderJobStore` `isOpen(id)`: the "is this the open job?" check written six times on the provider's job, quote, follow-up and parts screens; the quote form reads `parts`; nothing visible changes | built; checked on the phone (2026-11-11) | see `git log` |
| C15-4 which state a job screen shows (from Later, approved 2026-11-15 with the re-swept list, one commit for both stores): `lib/detailState` (`DETAIL_STATE` missing, error, loading, ready; a held job shows even after a failed refresh, another id's job or error reads as loading; with tests); `JobStore` and `ProviderJobStore` `jobFor(id)` and `viewState(id)` (with tests); both job screens read them instead of `isOpen` plus `isCurrent && store.error`; nothing visible changes | built — jest; phone check pending (browse only) | `fed7f95` |
| C15-5 the busy flag and busy labels (approved 2026-11-15): `JobStore` `isBusy`, `isCancelling`, `isRetiming`; `ProviderJobStore` `isBusy`, `isRejecting`, `isCancelling`, `isStarting`, `isCompleting`, `isMarkingPaid` (with tests); both job screens, `JobFooterAction` and `ProfileBookFooter` read them, so no screen reads `actionInFlight` or compares an action name; the labels stay in the screens; nothing visible changes | built — jest; phone check pending (browse only: the resting state; the busy states need a write on live) | `14872f8` |
| C15-6 the slot forms' footer and pick hint (approved 2026-11-15, option b): `RescheduleFormStore` and `FollowUpFormStore` `hasSelection`, `showsPickHint`, `showsFooter` (a refused submit with no times left keeps the footer for its error); `ProviderProfileStore` `hasSelection` (with tests); a new `screens/shared/SlotFormFooter` (the error, the submit button, "Pick a time above.") replaces the same footer written in `RescheduleScreen` and `FollowUpFormScreen`; `ProfileBookFooter` keeps its layout and reads `hasSelection`; nothing visible changes | built — jest; phone check pending (browse only, nothing submitted) | `b654729` |
| C15-7 a job card's start, title and spoken time (approved 2026-11-15; in `lib`, not a store: a card gets one row, and per-row store views would re-render every memoised card): `lib/dateTime` `formatDayAtTime` ("Sun 18 Oct at 14:00"); `lib/jobStatus` `shownStart` (the next visit, else the time asked for) and `jobTitle` ("{trade} with {name}") (with tests); `JobCard` and `UpNextCard` use them, and the accepted sheet's "will come on …" uses `formatDayAtTime`; nothing visible or spoken changes | built — jest; phone check pending (browse only) | `f1d74bb` |
| C15-8 the trades and districts load state (approved 2026-11-15, option A: loaded first everywhere): `lib/loadState` (`LOAD_STATE` error, loading, empty, ready; `listLoadState`, with tests); `CategoriesStore` and `DistrictStore` `loadState` (with tests); Home's trades, the signup trades, the Trades & rates form and both district pickers switch on it. One visible change: a failed reload no longer replaces a list already showing on Home, the signup trades or the district pickers (the form already kept it); the error shows only while nothing has loaded | built — jest; phone check pending (browse only) | `8d55229` |
| C15-9 photo tiles: dropped (Mahmoud, 2026-11-15). Each store builds a photo's source on every render so the token is never kept (`JobStore`, `JobPhotosStore`, `IntakeStore` `photoSource`); a store getter would cache it, and a shared helper would only move the four-line mappings | dropped | — |
| C15-10 name and amount in sheets and confirms: dropped (Mahmoud, 2026-11-15). The only repeat is `JobCompletedSheet` and `JobFooterAction`'s mark-paid confirm, whose sentences and fallback names differ ("The customer" starts a sentence, "the customer" doesn't); a getter would move the copy into the store or hand back half a phrase, for about 3 lines | dropped | — |
| C15-11 the open-job guard on the form screens (approved 2026-11-15, the `jobFor` swaps only): `ReviewFormScreen`, `QuoteFormScreen`'s job, `FollowUpFormScreen`'s provider id and `RescheduleScreen` read `jobFor(id)` (C15-4, already tested) instead of `isOpen(id) ? job : null`. Kept as they are, each would be a single-use store method: `QuoteFormScreen`'s revision check and parts, `PartsFormScreen`'s held brief. Nothing visible changes. C15 ends here | built — tsc, lint, jest; phone check pending (browse only) | — |
| C16 `screens/shared/JobList`: the tabs, list and per-tab empty message written on the customer's Jobs tab and the provider's home; each screen keeps its band, loading and error states; nothing visible changes | built; checked on the phone (2026-11-11) | see `git log` |
| C17 an overlapping time on booking or on changing a pending job's time (server `a97532b`) shows the server's message, read from a new `409 TIME_OVERLAP` code; every other 409 there keeps the client's copy. Server `e0b81d6` (code only on the requested-time guard; accept and follow-up stay `CONFLICT`), deployed to live 2026-11-10 | built; checked on the phone (2026-11-11) | see `git log` |
| P1 one error style: every action error and failed load in a `Notice` (read out as an alert), field errors in `captionS`. Booking, the provider's photo upload, slot taken in the quote card, the profile's "Use this time", `DiagnosisCard`'s analysis and trades errors, and the server's refusal on login, signup and the signup trades step move into a `Notice`; the trades form's selection error to `captionS`; `screens/shared/CallButton` holds Call and its error on the customer's job and a provider's profile (D7). Left out: the signed-out message on `LoginScreen` (information, not a failed action) | built; checked on the phone (2026-11-11) | — |
| P2 tokens `touchTarget` 44, `opacity` `disabled` 0.5 / `pressed` 0.8, `borderWidth` 1 replace the literals in the `ui/` primitives and the onboarding Skip row; `ChatComposer`'s `MIN_TOUCH` goes. Visible: `Link` pressed dims to 0.8 (was 0.7) | built; checked on the phone (2026-11-11) | — |
| P3 one section title: `Section`'s title is `heading6Semibold` (node 24:6002) everywhere; the `large` variant goes. Visible: section titles on both job screens, Trades & rates and Working hours grow from 15/700 to 17/600; the customer job's trade line matches them until the Later item "the trade as the header title". Also P2's last two `border…Width: 1` (`ChatComposer`, `SelectRow`) | built; checked on the phone (2026-11-11) | — |
| P4 working hours: Start and End are `ListRow`s (clock icon, time, "Change") in one `ListGroup`, as the Account's Working hours row, not a `Card` each | built; checked on the phone (2026-11-11) | — |
| P5 `screens/shared/JobsEmpty`: with no jobs at all, the provider's home shows one centred "No jobs yet. Customers who book you will show up here." under the paused and district notices, instead of three empty tabs; the customer's Jobs tab uses it too and gains pull-to-refresh and a failed-refetch `Notice` | built; checked on the phone (2026-11-11) | — |
| P7 the onboarding image is marked decorative (`accessible={false}`, `importantForAccessibility="no"`): TalkBack goes Skip → title → subtitle → Next; nothing visible changes | built; checked on the phone (2026-11-11; TalkBack, fresh install) | — |
| P8 unused tokens removed: `primary.light/subtle/dark/darkest`, `secondary.darkest`, `textMuted.ios`, `heading7Medium`, `spacing.none`, `radii.none/xs`, shadows `sm`/`hairline`; nothing visible changes | built; type-checked, no phone check needed | — |
| Cleanup C3 … C13, C15 from the 2026-11-08 audit (Mahmoud, 2026-11-08: "do all the cleanup"), resumed 2026-11-08 and stopping the evening of 11 Nov (C10–C12 not before the APK), each planned and approved on its own: C3a/b `ui/LoadState`; C4a/b `ui/Section`; C5 `formatTimeRange` + `shared/VisitRows`; C6 `ui/MetaRow`; C7 `shared/AccountRows`; C10–C12 split ProviderJobScreen, ProviderProfileScreen, ProviderAccountScreen; C13 provider text formatters to `lib`; C15 store computeds (one store per commit). Audit proposals P1–P8 (visual or token changes) are decided one by one | done (C10–C12 on 2026-11-14; C10 and C11 phone checks pending); C10 built (2026-11-14): `ProviderJobScreen`'s photos section, footer action (with the start, complete and mark-paid confirms) and completed sheet move to `screens/provider/JobPhotosSection`, `JobFooterAction`, `JobCompletedSheet`; nothing visible changes; phone check pending (`27136ef`). C11 built (2026-11-14): `ProviderProfileScreen`'s "Available times" section and its footer (Request this time, Use this time, the pick hint) move to `screens/customer/ProfileSlotsSection` and `ProfileBookFooter`; nothing visible changes; phone check pending (`67bd262`). C12 not needed (2026-11-14): `ProviderAccountScreen` is 211 lines, already split into `AcceptingSwitch` and `RateRows` inside the file; its header comment now says it's the Account tab (since D-P4). The cleanup is done (`94b5b9f`) | — |
| Two design moves (UI-only, approved 2026-11-14): the provider's "Decline this request" and "Cancel this job" become destructive `Link`s ("Declining…", "Cancelling…"), as the customer's Cancel since UX5 and `fixify-ui` SKILL.md's rule, still confirmed; a provider's profile's "Customer ratings" and "Customer reviews" on `ui/Section`, so the title-to-content gap is `sm` as on the page's other sections (was `md`) | built; phone check pending | `a897fa2` |
## Audit proposals P1–P8 (2026-11-08 audit; visual or token changes, decided one by one)

- **P1** one error style (`Notice` for action errors, `captionS` for field errors; includes D7, a shared Call button): built, see the table.
- **P2** tokens: `touchTarget` 44, opacity `disabled` 0.5 / `pressed` 0.8, `borderWidth`; `Link`'s pressed 0.7 changes to match: built, see the table.
- **P3** one section title style: `heading7Bold` (both job screens) vs `heading6Semibold` (provider profile, quote form): `heading6Semibold` chosen, built, see the table.
- **P4** working hours rows as `ListRow`s in a `ListGroup`, not a `Card` per row: built, see the table.
- **P5** a whole-screen empty state on the provider home, as the customer's Jobs tab has: built, see the table.
- **P6** experience copy: "6 yrs" (provider Account) vs "6 years experience" (`ProviderCard`): already one form, "N years experience" from `lib/providerText` (U9 `bae4cbf`, C13 `42534bd`); nothing to build.
- **P7** the onboarding image on `expo-image` (or a primitive), and marked decorative: marked decorative, stays on React Native's `Image` (`expo-image` needs an explicit size; no visible gain for bundled PNGs), see the table.
- **P8** remove unused tokens: `primary.light/subtle/dark/darkest`, `secondary.darkest`, `textMuted.ios`, `heading7Medium`, `spacing.none`, `radii.none/xs`, shadows `sm`/`hairline` (recheck each before removing): each rechecked with no use outside `theme.ts`, all removed, see the table.

## UX pass (approved 2026-11-10; Mahmoud calls the deadline)

From the 2026-11-10 research (NN/g, Google PAIR, WCAG 2.2) and the customer and provider audits.
Order: UX1 labels that say what happens · UX2 provider next-step line, footer errors at the
footer · UX3 confirm Mark paid, Start off-day, customer decline + its next step · UX4 provider
setup (hours prompt, Working hours row always shown) · UX5 customer job screen (who/when card
with Call first, Cancel as a destructive Link, Paid in the price card) · UX6 list triage ·
UX7 (split 2026-11-10: 7a pull spinner only on a pull, 7b `EmptyState` action, 7c reasons
under disabled buttons) · UX8 slot picker by day. Each is planned and approved on its own. The
decisions it left open are settled in UI pass 2 below; server asks still open: `customerPhone`,
the customer's own diagnosis on the job, `hasReview` on list items.

| Step | Status | Commit |
|---|---|---|
| UX1 labels that say what happens: the booking screen is "Send a request" and its button "Send request"; the profile's "Book this time" is "Request this time"; the customer's first Jobs tab is "Requests" ("No open requests."; "No jobs yet. Find a provider from Home."); a revised price's Decline reads "Keep agreed price"; Urgent is a `SwitchRow` ("Tells the provider this can't wait") in a `ListGroup`, not a lone `Chip` | built; checked on the phone (2026-11-11) | see `git log` |
| UX2 the provider's next-step line: `ProviderJobStore.nextStep` under the status says where the job stands and what to do ("Waiting for Rana Khoury to accept your quote of $40.00.", "Booked for …. Start the job when you arrive.", "Job done. Mark it paid once … pays you $40.00 in cash.", …), so the empty footer is explained; `screens/shared/NextStepCard` holds it and the customer's headline; an action's error shows in the fixed footer above its button, not mid-scroll | built; checked on the phone (2026-11-11) | see `git log` |
| UX3 actions that can't be undone ask first: the provider's Start, only when the visit is booked for another day than the phone's date ("Start this job now?", the booked day and time; `lib/dateTime` `isOnDate`, `ProviderJobStore.offDayStart`); Mark as paid, naming the customer and the amount ("Only once … has paid you $40.00 in cash. This can't be undone."); the customer's Decline of a first quote ("Decline this quote?", Decline quote / Keep quote; a revision's Keep agreed price isn't asked). After a declined quote the customer's line says "You declined the quote. … may send a new price, or you can cancel this request." | built; checked on the phone (2026-11-11) | see `git log` |
| UX4 provider setup: the home shows "Set your working hours so customers can book you" (opens Working hours) under the district card when no hours are set (`AvailabilityStore.hoursMissing`); the empty jobs copy says why nobody can book (`AvailabilityStore.bookingBlock`): "You're closed, so customers can't book you." or "Finish the steps above so customers can book you.", otherwise "Customers who book you will show up here."; the profile's Working hours row reads Set when empty, Change otherwise (it was already always shown once the profile loads) | built; checked on the phone (2026-11-11) | see `git log` |
| UX5 customer job screen: who, trade, Asked for/Time, address and urgency in one flat card with Call as its last row (Call was at the bottom of the page); Job details is a card as on the provider side; "Paid in cash" sits in the price card (`QuoteCard` `paidAt`); Cancel this job is a destructive `Link` ("Cancelling…" while sent), still confirmed, not a full-width red button. Both job screens show the asked-for time only until a visit is booked (`JobStore.askedFor`, `ProviderJobStore.askedFor`), so it never disagrees with the visits | built; checked on the phone (2026-11-11) | see `git log` |
| UX6 list triage: the provider's home has a Waiting tab ("To do · Waiting · Booked · Past") for pending jobs with a quote sent, so To do holds only what needs them (a declined quote stays in To do); the user's move first: the provider's urgent requests and the customer's quotes to review lead their first tab, Booked has jobs under way and then the soonest visit first (`JobsStore` `JOB_GROUPS`, `selectedJobs`); the provider's card shows the address and a red "Urgent" (`MetaRow` `color`), the customer's a line of their description | built; checked on the phone (2026-11-11) | see `git log` |
| UX7a the pull spinner shows only on a pull: a focus refetch no longer drops it in on every visit. `helpers/PullState` (`isPulling`, `run`) is held by each pulled store; the jobs lists, both job screens, the provider list and profile, notifications, reviews, the provider's profile and the follow-up form use it. First loads keep their `Spinner` | built; checked on the phone (2026-11-11) | see `git log` |
| UX7b empty states offer the next step: `EmptyState` `action` (a full-width primary `Button`); the customer's Jobs with no jobs ("No jobs yet. Jobs you book will show here.") and an empty Requests tab show **Find a provider** (Home; `JobList` `emptyActions`, `JobsEmpty` `action`); a provider list empty in a district shows **Change district** | built; checked on the phone (2026-11-11) | see `git log` |
| UX7c a button that stays off until the user acts says why under it (`bodyM`, `textMuted.default`, centred, as Parts' limit line): "Pick a time above." under Request this time, Use this time and Book this visit; Get diagnosis "Send a message about the problem first.", Diagnose again "Send a photo or more detail, then diagnose again." (`IntakeStore.analysisHint`; replaces the low-confidence line); the composer's photo limit (`IntakeStore.photoHint`, `ChatComposer` `photoHint`); "A job can hold up to 30 photos." (`JobPhotosStore.isFull`). Never while busy, after an error or at the cap | built; checked on the phone (2026-11-11) | see `git log` |
| UX8 slot picker by day, as the schedule sheet in "Tasker's Profile.png" (a date, then its times): a row of `ui/DayChip`s ("Wed / 11"), only the days with times, the first chosen on open; under it only that day's times (`screens/shared/SlotPicker` `SlotDayPicker`, on the provider profile and Book follow-up). Another day drops a time chosen on the one before; a reload that loses the chosen day, or a new length, shows the first day (`pickShownDay`, `shownDay`, `selectDay` in `ProviderProfileStore` and `FollowUpFormStore`) | built; checked on the phone (2026-11-11) | see `git log` |

## UI pass 2 "your move" (approved 2026-11-10, all recommendations taken)

Research, sources, contrast ratios and file:line: `docs/ui-research-2026-11-10.md`. Each step
is still planned and approved on its own; about 3 steps per session.

Settled decisions:

- `textMuted.subtle` → #67737B (4.87:1 on white, 4.53:1 on `surface.background`).
- Sentence case for all UI text; 8 strings change case only (onboarding steps 1–3, login,
  "Customer ratings" / "Customer reviews" on the provider profile).
- A fourth status tone ACTION = `text.inverse` on `primary.default` (5.70:1); the status wording
  stays the non-colour cue. `isYourTurn(job, role)` in `lib/jobStatus`, also used by
  `JobsStore` ordering.
- Your turn: customer "Quote to review", "New price to review"; provider "New request",
  "Quote declined". Urgent stays sort-only.
- Jobs tab badge: the your-turn count; tokens `badge.dot` 6, `badge.count` 16; `status.error`
  with `text.inverse` (4.98:1); "99+"; hidden while Jobs is open; jobs load on Home focus.
- Action-line copy is written in V2b's plan for approval.
- Per-day hours: a "Same hours every day" `SwitchRow`; off shows 7 day `ListRow`s, each
  opening the time picker for that day.

| Step | Status | Commit |
|---|---|---|
| V0 research doc and this section | done | `b515849` |
| V1 `textMuted.subtle` → #67737B (no longer a Figma Neutral swatch; accepted 2026-11-10); 8 strings to sentence case | built; checked on the phone (2026-11-11) | see `git log` |
| V2a ACTION tone (`text.inverse` on `primary.default`) and `isYourTurn` in `lib/jobStatus`: "Quote to review", "New price to review", "New request" and "Quote declined" get a solid blue band on the cards and both job screens; `JobsStore` ordering uses it, and a customer's new price to review leads Booked (approved 2026-11-10) | built; checked on the phone (2026-11-11) | see `git log` |
| V2b a your-turn job's card ends with its next move in brand blue with a chevron (`lib/jobStatus` `yourTurnAction`: "Review the quote of $40.00", "Review the new price of $55.00", "Send a quote", "Send a new quote"; read out in place of "Open job"); the provider's next-step card is filled brand blue on a new request or a declined quote (`Card` `filled`, `NextStepCard` `tone`, `ProviderJobStore.isYourTurn`). The customer's job screen shows no next-step card on their turn: the quote card leads. No hairline above the action line (no colour in a screen stylesheet; approved 2026-11-10) | built; checked on the phone (2026-11-11) | see `git log` |
| V3a + V3b, one step: `PillTabBar` item `badge` (a `status.error` count on the icon's corner, token `badge.count` 16, "99+"; `badge.dot` not added, nothing uses it); `JobsStore.yourTurnCount`; `RoleTabBar` puts it on each role's Jobs tab (`RoleTab.showsYourTurn`) while another tab is open, spoken as "Jobs, 2 need you"; as fresh as the last jobs load (the customer's Home focus since V4a) (approved 2026-11-10) | built; checked on the phone (2026-11-11) | see `git log` |
| V4a customer Home leads with one job in place of the banner (`JobsStore.upNext`: the customer's move, then a job under way, then the soonest booked visit; a request still waiting for a quote keeps the banner). `screens/customer/UpNextCard`: filled brand blue "Needs you" with the action line on their turn, otherwise the white card of "Home (1).png" ("Up next" / "In progress", day and time). Jobs load on Home focus; no jobs error on Home (approved 2026-11-10) | built; checked on the phone (2026-11-11) | see `git log` |
| V4b the provider home's band says today's work under their name: "Today: 2 visits · 1 request to answer" (`JobsStore.visitsOn`: booked and under-way jobs whose `nextVisit` is on the phone's date, so it counts visits left and one per job; `lib/providerText` `todaySummary`; the requests are `yourTurnCount`). "Today: no visits · 3 requests to answer", "No visits today"; "Your jobs" while loading, on a failed load and with no jobs at all (approved 2026-11-11) | built; checked on the phone (2026-11-11) | see `git log` |
| V5a `ui/Skeleton` (a line of a type variant or an avatar-sized circle, `surface.subtle`, pulsing through `lib/motion` `SKELETON_PULSE`, still under reduce motion) and `screens/shared/ListSkeleton` (three generic flat cards, one screen-reader stop) in place of the first-load spinner on 5 list screens: both roles' jobs, the provider list, notifications, the provider's reviews; the tabs still arrive with the list (UI-only, approved 2026-11-11) | built; checked on the phone (2026-11-11) | see `git log` |
| V5b skeletons on both job screens and the provider profile: `screens/shared/DetailSkeleton` (`lead` `profile` or `summary`, then two titled cards; one screen-reader stop) in place of the first-load spinner; `Skeleton` line `align`; `Screen` `entering` (`default`, `none`: Reanimated's `LayoutAnimationConfig skipEntering`) on the three loaded screens, so the content that replaces the skeleton doesn't also rise. The inner spinners (times, photos, timeline) stay; no placeholder for the status band; the profile lead's corners are `radii.lg` against `ProfileHeader`'s `radii.xl`. Not confirmed off the phone: that `skipEntering` behaves as documented on the installed Reanimated (UI-only, approved 2026-11-11) | built; checked on the phone (2026-11-11) | see `git log` |
| V6a `WorkingHoursFormStore` per day: `sameEveryDay` and a `perDay` draft (a window or closed per weekday) beside the one-window draft; `open()` seeds both, a stored day with two windows keeps its first; `setSameEveryDay` copies the shared window onto the chosen days, or back takes the open days and the first window from Monday; `setDayOpen` (9:00–17:00), `setDayStart` (moves the end), `setDayEnd`, `endOptionsFor`; submit sends the current mode's draft; `hadMixedHours` is `losesStoredHours` (per mode). Always opens on one window for now, so nothing visible changes until V6b | done — jest | see `git log` |
| V6b Working hours per day: a "Same hours every day" `SwitchRow` on `/hours`; off, "Your week" lists 7 `ListRow`s (the day, "9:00–17:00" or "Closed", "Change") opening `/hours-day` (new `WorkingHoursDayScreen`: "Open on Monday" switch, Start and End rows, "Saved with the rest of your week.", Done), whose times open `/hours-time?weekday=`; the day screen sits between the row and the time list because one list can't close a day (A5 said the row opens the time list); `screens/provider/HoursTimeRow` shared by both forms; `lib/workingHours` `parseWeekday`, `windowLabel`, day names; stored hours that differ by day open per day; the loss note per mode | built; checked on the phone (2026-11-11) | see `git log` |

### Smoothness and "too boring" (decided 2026-11-10)

Research, sources and the decisions: `docs/ui-research-2-2026-11-10.md`. Nothing from it goes
to Later: each item is a step below or cut (FlashList and list tuning, the Reanimated flags,
predictive back, a "Top rated" label, more avatar colours, trade drawings). Each step is still
planned and approved on its own.

Order: V2b, V7, V11, V4a, V8, V9, V5a (with V12), V5b, V10, V13 (V14, V16a, V16b and V15 cut). V3a/b,
V4b and V6a/b keep their places in the table above.

Settled decisions:

- Perf-monitor readings are not a gate: V11 and V12 remove both suspects.
- Flat cards: no shadow, a `border.default` hairline. A deliberate departure from Figma node
  24:3300.
- One press language: a ripple wherever a surface is pressed; text and icon targets keep the
  `pressed` opacity.
- Avatars: three looks from existing tokens; no new tokens.
- Libraries: `react-native-keyboard-controller` and `lottie-react-native` (approved
  2026-11-10) were removed on 2026-11-11: the native rebuild could not be made
  (`docs/decisions.md`).

| Step | Status | Commit |
|---|---|---|
| V-docs research doc 2 and this section | done | see `git log` |
| V7 motion basics, all in `lib/motion`: tabs cross-fade (`TAB_ANIMATION` on both roles' `Tabs`); `PRESS_SPRING` is Material's fast spatial spring (stiffness 1400, damping ratio 0.9; was 320 at about 0.65); pushed screens slide in from the right (`STACK_ANIMATION` in `pushedScreenOptions`, the auth forms and onboarding; switching groups keeps the platform default). The slide is reverted if it loses on the phone. Not confirmed from the docs: that the tab fade and the slide stop under Android's "Remove animations" | built; checked on the phone (2026-11-11) | see `git log` |
| V8 one press language: `ui/ripple.ts` (`RIPPLE_ON_LIGHT`, `_BRAND`, `_TINT`, `_SUBTLE`, existing tokens); `Button` ripples by variant and pressable `Card` in front of its content (`foreground`), both keeping the sink; `Chip`, `DayChip` and `SelectRow` ripple instead of dimming; rounded ones set `overflow: 'hidden'`; `ListRow`, `SwitchRow`, `SegmentTabs` and `PillTabBar` read the shared constant (UI-only, approved 2026-11-11). Not confirmed off the phone: the foreground ripple's clipping on a rounded card | built; checked on the phone (2026-11-11) | see `git log` |
| V9a one big figure per screen (split from V9, approved 2026-11-11): the job's price in `heading2` on `QuoteCard` and on the provider's Price section (added so both sides match), the average in `RatingSummary` in `heading2`, `ProviderCard`'s price in `heading6Semibold` (UI-only) | built; checked on the phone (2026-11-11) | see `git log` |
| V9b the next visit's day and time on both job screens: the first visit not done or cancelled (a computed in `JobStore` and `ProviderJobStore`), its day in `heading4` with the time range under it and the status on the right, the other visits as plain rows under it in the server's order; nothing big when every visit is done or cancelled, or once the job itself is completed, cancelled or rejected; `lib/jobStatus` `isOpenVisit`; a proposed new time is not shown, the booked time is (as before) | built; checked on the phone (2026-11-11) | see `git log` |
| V10 avatars coloured by name: `lib/avatarTone` (the name's character codes mod 3; spacing and case ignored; a blank name is grey); `Avatar` `subtle` takes `primary.ink` on `primary.tint`, `secondary.ink` on `secondary.tint` or `textMuted.default` on `surface.subtle` (9.4, 5.2, 5.8 to 1); `filled` unchanged; no new tokens, no border; the fills against a white card are 1.05–1.15 to 1, carried by the initials | built; checked on the phone (2026-11-11) | see `git log` |
| V11 flat cards and `ProfileHeader`: a `border.default` hairline (`StyleSheet.hairlineWidth`, as `ListGroup`), no shadow; departs from Figma nodes 24:3300 and 24:6002 on purpose; the then-unused `shadows.lg`, `resolveShadow` and its test are removed (UI-only) | built; checked on the phone (2026-11-11) | see `git log` |
| V12 cards in a list don't each fade up: `Card` `entering` (`fade` default, `none`), `none` on `JobCard`, `ProviderCard`, `ReviewCard` and the skeleton's cards; built inside V5a (UI-only) | built; checked on the phone (2026-11-11) | see `git log` |
| V13 "Available today" on `ProviderCard`: `lib/providerText` `isAvailableToday` (the earliest slot falls on the phone's date via `isOnDate`; the server offers only slots from now on); a `StatusStamp` `open` at the right end of the rating row; the "Next available" line stays; TalkBack adds "available today"; a list loaded before midnight keeps its stamp until the next focus or pull | built; checked on the phone (2026-11-11) | see `git log` |
| V14 type scale 18 → 14 variants: `heading5` → `heading4`, `heading6` → `heading6Semibold`, `bodyS` → `caption`, `heading3` → `heading2` (UI-only, ~60) | cut 2026-11-11: the second session's 18 → 8 runs instead, re-planned against HEAD (doing both would touch every call site twice) | — |
| Fix: `QuoteCard`'s answer buttons stacked, main action first; side by side, "Keep agreed price" wrapped and stretched both | done; checked on the phone (2026-11-11) | `5f66d84` |
| V15 `ui/Animation` (Lottie); AI analysing and booking sent | cut 2026-11-11 (no native rebuild) | — |
| V16a install `react-native-keyboard-controller` and `lottie-react-native` | cut 2026-11-11: both uninstalled, the native rebuild could not be made (a full disk, then a locked Gradle cache) | see `git log` |
| V16b `FormScrollView` and the intake composer on `react-native-keyboard-controller` | cut 2026-11-11: built (`d0a7010`), reverted (`61690d7`) | see `git log` |

## UI foundation pass (started 2026-11-11; one item planned and approved at a time)

Order: 1 type scale, 2 layout primitives (2a `Page`, 2b `Footer`, 2c `ChipRow`; `ContentRow` dropped 2026-11-14: no
row pattern repeats enough for a primitive), 3 sheets,
4 the remaining skeletons (Home trades, trade chips, `DistrictList`, Intake, ProviderAccount,
slots), 5 the success moment (Reanimated only). No APK build between 1a and 1c: until 1c, some
screens are on the new scale and some on the old.

Type scale (approved 2026-11-11): 10 variants, `display` 30/800, `headline` 24/600, `title`
19/600, `titleSmall` 17/600, `label` 15/600, `body` 15/400, `labelSmall` 13/500, `bodySmall`
13/400, `overline` 13/700 in capitals, `badge` 11/400 (the tab count only). Old → new:
`heading2`, `heading3` → `headline`; `heading4`, `heading5` → `title`; `heading6`,
`heading6Semibold`, `buttonLMedium` → `titleSmall`; `heading7Bold`, `bodyLMedium` → `label`;
`bodyL`, `bodyM` → `body`; `captionL`, `captionM` → `labelSmall`; `bodyS`, `caption`, `captionS`
→ `bodySmall` (the tab count → `badge`). `ProfileHeader`'s subtitle is `body` in `secondary.ink`.

| Step | Status | Commit |
|---|---|---|
| 1a the 10 variants in `theme.ts` beside the old 18; every `ui/` primitive on them (incl. `TextInput`'s and `ChatComposer`'s own text); `Link` in `label` (15/600) so links read as actions; `letterSpacings` `display` −0.6, `headline` −0.5; `theme.test.ts`; the fixify-ui reference's type paragraph and primitive rows (~110 / 5) | done | `8bb45db` |
| 1b customer screens on the new variants (12 files); two approved moves: `QuoteCard`'s price in `headline` under an `overline` label ("Quote", "New price", "Agreed price") as the card's focal point, the job's title in `title` on the customer's job screen (~60) | done | `c499d52` |
| 1c provider, shared, auth and onboarding screens on the new variants (27 files, incl. `pushedScreenOptions`' header titles in `titleSmall`); one approved move: the provider's Price card leads with the figure as `QuoteCard` does (an `overline` label over the price in `headline` `primary.default`) (~82) | done; checked on the phone (2026-11-12) | `7fa7ae1` |
| 1d delete the 16 old variants (`display` and `overline` stay); the fixify-ui reference and `SKILL.md`; one approved move: `headline`, `title` and `titleSmall` in tabular figures (`theme.tabularVariants`), so prices and times keep their width; `Button`'s label in `label` (15/600, M3's Label Large), as 17/600 outweighed the text around it (the revised quote's Accept and Keep agreed price) (~16, −48) | built; phone check pending (whether Inter's `tnum` takes effect, the smaller button labels) | `ccce202` |
| 2a `ui/Page`: the scrolling body inside `Screen` (padding and gap `lg`, `refreshing`/`onRefresh`) on 9 screens (Job, ProviderProfile, FollowUpForm, ProviderAccount, ProviderJob, Reviews, WorkingHours, WorkingHoursDay, Account); one approved move: the pull-to-refresh spinner in `primary.default` (~98) | built; phone check pending | `c159f92` |
| 2b `ui/Footer` on ProviderProfile, FollowUpForm and ProviderJob; two approved moves: the footer as a white dock with a `border.default` hairline that pads the bottom inset itself (each screen leaves out `'bottom'` while it shows; `ProviderJobStore.hasFooterAction`), and the error `Notice` above the button on all three (~80) | built; phone check pending | `3281b94` |
| 2c `ui/ChipRow` on the 7 chip sets (signup and provider trades, working days, the diagnosis's trade pick, sort, visit length, a day's times); two approved moves: each set named for screen readers ("Your trades", "Working days", "Choose a trade", "Sort providers", "Visit length", "Times on {day}"), a radio group when one is chosen; a `checkmark` on a chosen multi-select `Chip`, as M3's filter chip (~77) | built; phone check pending (whether TalkBack reads the multi-select sets' names) | `b4ef9ab` |
| 3a `ui/Sheet` (RN `Modal`: a `surface.scrim` scrim, a white panel rising with `SHEET_ENTERING`, closed by the scrim or back; `@gorhom/bottom-sheet` not adopted, `docs/decisions.md`); two approved moves: the provider's photo source (camera or library) moves from a dialog to a sheet of two rows (`JobPhotosStore.sourceKind`, `chooseSource`, `closeSource`; `choosePhotoSource` removed), and the scrim at 32% black (~120; ~193 written, the 50% rule flagged and approved as one commit) | built; phone check pending | `0e5540b` |
| 3b the sheet's drag handle (`sheetHandle` 32×4) and drag to dismiss; open and close on shared values (`SHEET_OPEN` 300ms decelerate, `SHEET_CLOSE` 200ms accelerate), so the scrim, back and a drag slide it out; two approved moves: the scrim fades with the drag, a faster close than open (~74) | built; phone check pending | `cf0309d` |
| 4a `Skeleton` `chip` shape (`short`/`long` pills, `day` squares, `touchTarget` high) and `screens/shared/ChipsSkeleton` on the trade chips (signup, the provider's trades, the diagnosis) and both slot pickers; two approved moves: the slot picker loads as its own outline (days over times), the chips in mixed widths (~74) | built; phone check pending | `8b05968` |
| 4b `Skeleton` `bubble` shape; skeletons for the Home trades (6 tiles), `DistrictList` (8 rows), the intake conversation and ProviderAccount (`DetailSkeleton`, Log out kept below); one approved move: the intake loads as a conversation, bubbles alternating sides from the bottom (~116) | built; phone check pending | `7c8bffa` |
| 5a `ui/SuccessMark` on "Request sent" (`IconBadge`'s `popIn` and `SUCCESS_ENTERING` removed); two approved moves: a layered moment (circle, check, a ring spreading once; 80 where the badge was 40), the success announced to TalkBack (~76) | built; phone check on `fixify_verify` with 5b–5d (Mahmoud) | `9993f22` |
| 5b review submitted, inline: `ReviewFormStore.sentRating` (with tests); the review screen thanks the customer in place ("Thanks for your review", "It's on {provider}'s profile now, where other customers can see it.", "Back to the job") instead of going back; two approved moves: the sent stars echoed back, the line saying where the review went (~72) | built; phone check on `fixify_verify` with 5c–5d (Mahmoud) | `d253ab4` |
| 5c quote accepted, in a sheet: `Sheet` `variant="success"` and `closeLabel`; `JobStore.accepted` (`booked` or `newPrice`, set only once the server took it; `dismissAccepted`; with tests); the job screen's sheet ("You're booked", "{provider} will come on {day} at {time}.", "You'll pay {price} in cash when the job's done."; "New price agreed", "{provider} will carry on at {price}, paid in cash when the job's done."; "Done"); two approved moves: the sheet restates the deal from the refetched job, "Done" slides it out as the other closes do (~106) | built; phone check on `fixify_verify` with 5d (Mahmoud) | `26e72f6` |
| 5d job completed, in a sheet: `ProviderJobStore`'s `act` returns whether the server took it, `completed` (with tests), `dismissCompleted`; the provider's job screen's sheet ("Job complete", "{customer} can now review your work.", "When {customer} pays you {price} in cash, mark it as paid.", "Done"); one approved move: the sheet hands over the next step, Mark as paid staying in the footer (~69) | built; phone check on `fixify_verify` with 5a–5c (Mahmoud) | `bf63fb9` |

Figma diff tables: the API answered 429 on 2026-11-11 ("retry after 284730 seconds", about
2026-11-14). Until it lifts, each step's table is built from the recorded extraction (`theme.ts`
and the fixify-ui reference as of `66c43ee`, `docs/progress-archive.md`), each row marked
"recorded, not re-fetched". On 2026-11-14 it answered 429 again ("retry after 32881 seconds",
about 23:00 that day). On 2026-11-15 one fetch passed (node 32:5579, diffed: the heading and
tile labels match but for the approved type scale; `UpNextCard` has no node), then 429 again
("retry after 350741 seconds", about 2026-11-19). On 2026-11-20 the first fetch (26:9583) got
429 again ("retry after 303759 seconds", about 2026-11-24; Figma names the cause: a Viewer or
Collaborator seat on the Starter plan has limited API access). Owed, to fetch and diff once the limit lifts:
- 1b, node 24:3300: `ProviderCard`'s name, trade line, "from" and price, the results line.
- 1b, node 24:6002: the profile's body text (Experience & Specialities, trades and rates,
  available times).
- 1b, node 26:9583: the Booking summary card (built as one form, U3).
- 1c, node 24:6002: the header title ("Tasker Profile" over a pushed screen) and the review
  card's name, date and text (`ReviewCard`).
- 1d, node 23:641: which of the 16 old text styles the welcome, onboarding, login and signup
  frames use; the recorded diff maps all 16 to the new scale as intended departures.

FD, the five diffs from the PNGs (2026-11-20, Mahmoud: option A). Every design value is an
estimate read from a crop of the PNG in `../fixify-design/` (about 1 px per pt), not
re-fetched; a row too close to call is re-checked against the API once it answers.

| Element (node) | Design, PNG estimate | Code | Token match |
|---|---|---|---|
| Booking summary card (26:9583) | white card, ~8 radius, ~16 padding; title row, divider, label/value rows (labels ~12 muted, values ~12 semibold, right) | `Card` flat (`radii.lg`, `spacing.md`); provider `titleSmall`, trade `bodySmall` muted, day and time `body`, duration `bodySmall` muted, stacked | radius kept (flat cards app-wide); label/value rows: UP9 (`DetailRow`) |
| Booking total (26:9583) | "Total $20/H", ~14 semibold | none | none by design: the price comes with the quote |
| Confirm button (26:9583) | full width, ~52 high, ~6 radius, ~15 bold | `Button` primary full width, `radii.md`, `label` 15/600 | size ✓; radius kept |
| Confirmation (26:9583) | dialog: blue check ~58, "Order received" ~17 semibold, body ~13 centred, "Home" | full screen: `SuccessMark` (`avatarSizes.lg`, `secondary.tint`), "Request sent" `title` 19/600, body 15 muted, summary card, See your job and Done | intended departure (a screen, green success); title ≈ |
| Provider name (24:3300) | ~17 semibold | `label` 15/600 | **drift**: `titleSmall` 17/600 matches |
| Trade line (24:3300) | ~11 regular | `bodySmall` 13 muted | scale (no 11 step) |
| Price (24:3300) | ~17 semibold, then "/hr" ~14 muted | "from" `bodySmall` muted above, price `titleSmall` 17/600 | size ✓; "from" is copy (a base rate, not hourly) |
| Avatar (24:3300) | photo ~40 | initials, `avatarSizes.md` 40 | ✓ (no photos) |
| Card and list (24:3300) | ~12 radius, ~16 padding, ~10 between cards | flat `radii.lg` 16, `spacing.md`, `spacing.sm` 8 | close, kept |
| Results line (24:3300) | "Results (135)" ~11 muted | `bodySmall` 13 `textMuted.strong` | scale ✓ |
| Header title (24:6002) | "Tasker Profile" ~18, regular to medium | "Profile", `titleSmall` 17/600 (`pushedScreenOptions`) | ≈ ✓ |
| Section titles (24:6002) | ~16–17 semibold | `Section` `titleSmall` 17/600 | ✓ |
| Body text (24:6002) | ~14 regular, "Read More" green | `body` 15 `text.heading`, full text | scale ✓; no Read More (departure) |
| Review card (24:6002) | avatar and name ~16, date ~11 muted under it, green stars right, text ~14 | stars `sm` left, "Completed job · date" `bodySmall` muted right, text `body` 15 | no name (the server sends none); order differs; sizes by scale |
| Onboarding title (23:641) | ~19–20 semibold | `OnboardingSlideScreen` `headline` 24/600 | **drift**: `title` 19/600 matches |
| Onboarding body (23:641) | ~15 regular muted, centred | `body` 15 muted | ✓ |
| Welcome and login titles (23:641) | ~22 semibold | `headline` 24/600 `text.secondary` | ≈ ✓ |
| Login subtitle (23:641) | ~13–14 muted | `body` 15 muted | ≈ |
| Welcome tagline (23:641) | "Your Home, Fixed Fast" ~13 regular muted | `WelcomeScreen` `title` 19 muted | **drift**: `bodySmall` 13 matches |

Proposed from it, each its own UI-only item, not built: the provider card's name in
`titleSmall`; the onboarding slide's title in `title`; the welcome tagline in `bodySmall`
(both kept their old step in 1c's mapping, `heading3` to `headline` and `heading5` to
`title` in `7fa7ae1`, not a design choice); UP9 can now be planned from the 26:9583 rows.

## Next pass (approved 2026-11-14; each step planned and approved on its own)

Plan: notifications by day first (no native code, no server change), then a native build on
EAS, then Add to calendar, then the map-pinned address. Decided 2026-11-14: OpenFreeMap tiles
(free, no key) in MapLibre; the provider opens the pin in Google Maps through `Linking` (no
Google key or billing); native builds on EAS in the cloud (the local rebuild failed,
`docs/decisions.md`). Every new library is still asked for in its step's plan.

| Step | Status | Commit |
|---|---|---|
| N2 notifications by day, with icons: `lib/dateTime` `dayHeading` ("Today", "Yesterday", the weekday within 7 days, else the date; wall-clock digits only, with tests); one `JOB_EVENT_TYPE` → icon map (the list approved in N2's plan); `NotificationsStore.sections` (with tests), each row's meta "who · 9:00"; day headings in `overline` and an icon per card on `NotificationsScreen`; one design move: sticky day headings (`SectionList`) (~130 / 60). Built 2026-11-14 as planned with three approved moves (sticky headings in a new `ui/ListSectionHeader`; green `IconBadge` for a step forward (accepted, completed, paid, reviewed), blue otherwise; the unread dot on the badge's corner, `IconBadge` `dot?`); 9 Ionicons glyphs added | built — jest; phone check pending | `de57f81` |
| B1 a working dev build on EAS: `expo-dev-client` (to approve), `eas.json` with a `development` profile, `eas-cli` through npx; Mahmoud logs in (`npx eas login`); the dev APK runs on the phone from Metro; `docs/decisions.md` records EAS and lifts the native-library hold. No feature code. Built 2026-11-14 as one package (`com.mahjooj.fixify`, EAS-managed keystore; the old app uninstalled), `expo-dev-client` ~57.0.21, `eas-cli` through npx, project `@mahjooj/fixify`; `.eas/workflows/development-build.yml` (by hand, or a push to `main` touching native config; Android only) | done — dev build installed via QR; the app loads from Metro on the phone | `7bfee66` |
| K1 Add to calendar: `expo-calendar` (to approve) `createEventInCalendarAsync` (Android's own event screen, no permission); a `Link` under the next visit on both job screens; the visit's wall-clock start and end, unshifted, the address as the location (~50). Built 2026-11-15 as approved: `expo-calendar` ~57.0.6 through `expo-calendar/legacy`; `lib/dateTime` `wallClockToInstant` (`Asia/Beirut` through `Intl`, tests for +2, +3 and both switch days), the one UTC conversion (`docs/decisions.md`, "Times"); `lib/calendar` `addVisitToCalendar` (zone `Asia/Beirut`, a reminder 60 minutes before); `canAddToCalendar` (the next visit is `scheduled`), `addToCalendar` and `calendarError` on `JobStore` and `ProviderJobStore` (with tests); "Add to calendar" under the big next visit in `shared/VisitRows`. Titles "Fixify: {trade}, {provider}" and "Fixify: {trade} for {customer}"; the address as location, the description as notes | built — jest; needs a new EAS dev build, then the phone check | `98f954e` |
| M0 server change (Mahmoud, `fixify-server`): `requests.latitude`/`longitude` `DECIMAL(9,6)` NULL and `addressDetails` `VARCHAR(300)` NULL, validated inside Lebanon, returned on request details to both parties; the exact contract written in M0's plan; on `fixify_verify` and live before M2. Done by Mahmoud 2026-11-15: migration 012 with `chk_req_pin` (both or neither), `PIN_BOUNDS` equal to the client's box, coordinates returned as numbers, blank directions stored as null; deployed | done (server) | `88e8edf` (server) |
| M1a the map picker (approved 2026-11-15, split into M1a/b/c): `@maplibre/maplibre-react-native` 11.5.1 and `expo-location` ~57.0.23 (foreground only) with their plugins, so one EAS build carries M1's native code; `lib/geo` (`LEBANON_BOUNDS` a padded box, `isInLebanonBounds`, 6-decimal points, OpenFreeMap's style and attribution); `lib/links` `openUrl` (`lib/phone` now uses it); `ui/MapView`, the one MapLibre wrapper; `MapPickerStore` (closed, loading, ready, failed; retry remounts the map; confirm only on a loaded map at rest); `BookingFormStore.pin` (kept on another time, cleared after a booking and on sign-out, not sent until M2); `/book-pin` "Pin your location": the centre pin, a spinner while loading, "Couldn't load the map…" with Try again, the attribution as a muted `Link` to OpenStreetMap's copyright page (move 3), "Use this location". No entry until M2: opened by deep link (`fixify://book-pin`); if that doesn't route in the dev client, a `__DEV__`-only link that M2 removes | built — jest; needs a new EAS dev build, then the phone check | `196e03c` |
| M1b two approved moves: the pin lifts while the map moves and settles with a dot on the exact point; a hint pill ("Drag the map to put the pin on your building") that fades after the first drag. Built 2026-11-15: `screens/customer/MapPin` (rises `spacing.sm`, `PIN_LIFT_SPRING`, in place with reduce motion) over a dot in the new token `mapPinDot` (8, approved); `MapPickerStore.hasMoved` and `showsHint`, set only by a drag (`ui/MapView` `onMoveStart(byUser)` from MapLibre's `userInteraction`), kept on retry; the pill hairline-edged as a flat `Card`, fading out (`HINT_EXIT`) | built — jest; phone check with M1a's | `adf5680` |
| M1c "Use my location": a round locate button in a map corner; permission asked only on tap; denied, location off, and outside the bounds ("You're outside Lebanon; pin your address by hand"); with permission already granted and no pin, opens at the current position (zoom 17), else Beirut (zoom 12). No new build. Built 2026-11-15 as one step (approved): `lib/location`, the one wrapper (`lastKnownPoint`: never asks, a fix under 5 minutes old and within 100 m; `locate`: asks, checks location is on, a high-accuracy fix; both never throw, `docs/decisions.md`), with tests; a new `ui/IconButton` (approved; edged in `textMuted.faint` and with the light ripple, as the outline `Button`); `ui/MapView` `focus` eases the camera there; `MapPickerStore` `open` async with a sequence guard, `locate`, `isLocating`, `locateError` (also "Couldn't find your location…"), `focus` (with tests); the button at the map's bottom right, the error as a `Notice` in the footer | built — jest; phone check with M1a's (no new build) | `e52e90c` |
| M2 booking with pin and directions: a small pin preview on the booking screen opening the picker; "Directions for the provider" (building, floor, landmark) validated with a visible error; `addressText` stays required (whether the pin is required is decided in M2's plan); `api/requests`, `docs/server-contract.md`; CLAUDE.md's out-of-scope line on a free-text address changes in this commit. Built 2026-11-15 as approved: the pin optional; `api/requests` (`BookingWhere`: both coordinates or neither, directions optional; the three fields on `ServiceRequest`); `BookingFormStore` `addressDetails`, its 300 error (the backstop) and the "n/300" count from 250, the pin and trimmed directions sent, blank left out (with tests); `ui/TextInput` `maxLength?`; `ui/MapView` `interactive={false}` (TextureView), optional callbacks, a null label hides it; the token `mapPreviewHeight` (140); `screens/customer/BookingPinPreview` (move 1: a still map under the same pin, one card label, the map untouchable); the success card's "Pinned on the map" from the 201 (move 2); a Directions row on the customer's job; `CITY_ZOOM`/`STREET_ZOOM` move to `lib/geo`. The server's curl checks skipped (M0 done and deployed, per Mahmoud) | built — jest; phone check on the EAS build (browse only) | `d069075` |
| M3 the provider sees where: the "Where" card shows the address, the directions and a "Directions" button (`https://www.google.com/maps/search/?api=1&query=lat,lng` through `Linking`: the Google Maps app, else the browser); old requests without a pin show text only. Built 2026-11-15 as approved: `lib/geo` `directionsUrl` (with a test); `ProviderJobStore` `pin`, `openDirections`, `directionsError` "Couldn't open maps." (with tests); the provider's Where card: the directions, Urgent, and with a pin, at any status, a still map that opens directions and an outline "Directions" button; `MapPin` moves to `screens/shared/` and the still map becomes `screens/shared/PinMap` (the booking preview and the provider's); the customer's job shows "Pinned on the map" and the Directions row. A new `ui/MapLabel` (approved): the picker's hint, and OpenFreeMap's full credit ("OpenFreeMap © OpenMapTiles Data from OpenStreetMap") on every map: pressable at the picker's bottom left (the copyright page), plain on `PinMap`; the picker's footer keeps "Use this location" and the attribution error | built — jest; phone check on the EAS build (browse only) | `fd7c240` |
| U5r the rest of the U5 critique (from Later, approved 2026-11-15, UI only): the customer's Visits, Photos and Timeline as flat cards, as the rest of the job and the provider's; the trade as the header title on both job screens ("Job" until the job loads), the customer's card keeping its title (option a) | built; phone check pending | `5ccec0a` |
| CW the `ui/Card` Reanimated warning (from Later, approved 2026-11-15): a pressable card that fades in had `entering` and the press-scale transform on one Animated `Pressable` ("transform may be overwritten by a layout animation"); the fade moves to an outer `Animated.View` (a tile's grows to fill its cell), none for a list's card; nothing visible changes | built; phone check pending (the warning gone from Metro's log) | `d906515` |
| R1 reschedule, data and logic (approved 2026-11-15 with R2–R4: one shared picker screen, the your-turn signal on the job screen only): `api/requests` `proposeVisitTime`, `acceptVisitTime`, `declineVisitTime`, `withdrawVisitTime`; `lib/dateTime` `minutesBetween`; `lib/jobStatus` `visitProposal` and `proposalLine`; `JobStore` and `ProviderJobStore` `proposal`, `canProposeTime`, `proposalWaitsOnYou`, `visitLength`, `nextStepTone`, `timeAnswerBusy`, `timeError` (and the provider's `otherActionError`), the three answers through `act`, the proposal leading the next-step line (with tests); `docs/server-contract.md` "Rescheduling a visit" | built — jest | `8749767` |
| R2 answering a proposal on both job screens: `screens/shared/VisitProposal` under the visits in the Visits card ("New time proposed" overline, the day and time in `title`, "From {name}" or "Sent to {name}. The visit keeps its length."; the other side's "Accept new time" `Button` and "Keep current time" `Link`, no confirm; the proposer's "Withdraw" `Link`; the refused answer as a `Notice` there); both next-step cards take the store's `nextStepTone`; the provider's footer shows only `otherActionError` | built — jest; the phone check writes, so it waits for Mahmoud's yes on live | `3e39497` |
| R3 `RescheduleFormStore`: one visit's target (job, visit, provider, its length, its current start); the provider's slots at that length, less the current start; a day and a time; `submit` sends `proposeVisitTime` once (a stale 400 says so and reloads the times; a 409 says the visit changed); a paused provider's 409 is `notAccepting`; sequence-guarded, reset on sign-out (with tests) | built — jest | — |
| R4 the "New time" picker: `screens/shared/RescheduleScreen` (a "Current time" card with the day, the range and "The new time keeps the visit's length, …; {name} accepts or declines it."; "Pick a new time" with `SlotDayPicker`; a footer with "Propose this time" and "Pick a time above."; the skeleton, error with retry, "No other free time in the next 7 days…", each side's paused copy, and "This visit can't get a new time now." when the job isn't open or can't move); routes `(customer)/new-time/[id]` and `(provider)/move-visit/[id]`, titled "New time"; "Propose a new time" under the next visit on both job screens while `canProposeTime` (a deliberate departure from the design's overflow sheet) | built — jest; the phone check writes, so it waits for Mahmoud's yes on live (with R2's) | `725d33f` (with R3) |
| J1 the customer's photos and diagnosis on their job (server `6312318`: the issue card for both parties; approved 2026-11-15: photos only, loaded with the job): `JobStore.brief` loaded with the job (`getIssueCard` beside `getRequest`, one load and one error), `photos` (the customer's, in order), `diagnosis`, `isLateDiagnosis`, `photoSource` (with tests); `isWellFormedBrief` moves to `JobsStore` for both job stores; the provider's "AI diagnosis" card becomes `screens/shared/DiagnosisSection` (nothing visible changes); the customer's "Job details" shows their photos under the description, then "AI diagnosis" ("What the AI read from your description." or "Arrived after you booked.", then "Your provider confirms on site."). The provider's Call button (`customerPhone`) dropped from Later (2026-11-15) | built — jest; phone check pending | `32ee72c` |
| R5 a new time waiting on you, in the lists (from R1's Later line, approved 2026-11-15): `lib/jobStatus` `waitsOnYou` (the quote turn, or the next scheduled visit with the other side's open proposal on a booked or under-way job) and `yourTurnAction`'s "Review the new time: {day}, {time}" (a price waiting comes first); `JobsStore`'s order, your-turn count and up-next use it, so a Jobs card ends with the blue line, sorts first in Booked, counts in the tab badge, and Home's up-next card turns "Needs you" (with tests); the status band unchanged | built — jest; phone check pending (with R2–R4's) | `84f8be5` |
| W1b the hours time picker reads the store by field (from Later, approved 2026-11-15): `WorkingHoursFormStore` `HoursField`, `timeOptions`, `selectedTime` (null for a closed day) and `setTime`, for the shared window or one day (with tests); `WorkingHoursTimeScreen` reads them instead of branching on Start/End and the weekday; nothing visible changes. Dropped the same day: a shared helper for the reschedule getters in both job stores (it would save about 25 lines) | built — jest; phone check pending | `aea2ca9` |
| B2 a release APK on EAS (approved 2026-11-15): `eas.json`'s `preview` profile (APK, internal, no dev client; `env` sets `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_USE_RN_FETCH`, since `.env` is never uploaded); `.eas/workflows/preview-build.yml`, by hand only; `Fixify-deploy.md`'s release section moves from the local Gradle build to EAS; same package and keystore as the dev client, so it installs over it | built — config only; the EAS build and install are Mahmoud's | `1016ceb` |
| K2 a moved visit and the phone's calendar (from Later, approved 2026-11-15, UI only, option A): Add to calendar hands the event to the calendar app and gets no ID back, so the app can't change it later; under "Add to calendar" in `shared/VisitRows`, a muted note "If this visit moves, change it in your calendar too." Not taken: a note on the "Visit moved" event (B), and calendar permission with the app writing the event itself (C) | built; phone check pending (browse only) | `ae9ab95` |
| L4 one per-job list loader for `JobTimelineStore` and `JobPhotosStore` (from Later): dropped (Mahmoud, 2026-11-15). A shared `helpers/JobListLoad` would be about +55 lines while the stores shrink by about 50 (86 → 45, 209 → 185), because each store keeps pass-through getters for the fields screens and tests read, and the photo upload writes into the list; about +5 lines net and a layer between the screens and the data, for no change in behaviour. The Later line's "~35 lines saved" didn't count those | dropped | — |

## UI pass over every screen (from Later; review approved 2026-11-15)

The 33-screen review (fixify-ui workflow) ranked eleven steps; each is planned and approved on
its own. Order: UP1 → UP2 → UP3 → UP4 → UP6 → UP5 → UP10 → UP7 → UP11 → UP8. UP9 waits for the
node 26:9583 fetch (about 2026-11-19). Decided with the review: A `ui/RefreshControl` in
`primary.default` (UP4); B `maxFontSizeMultiplier` on `Avatar`'s initials only, a local
constant (UP2); C `Notice` has no tone, so a warning colour pair for the AI safety note (UP6);
D a show/hide password toggle on `TextInput`, opt-in, on Login and Signup (UP11); E the copy
(UP8), with "Closed" kept for a closed day in Working hours; SessionError keeps its "Try again"
action, so its fallback reads "We couldn't restore your session. Try again." (UP5).

| Step | Status | Commit |
|---|---|---|
| UP1 accessibility in the primitives: `Section`'s and `HeaderBand`'s titles announced as headings (as `ListSectionHeader`); `TextInput` reads its error with its label on focus ("Email, Enter your email."); Login's signed-out message is a `Notice` (an alert) instead of centred red text | built; phone check pending (TalkBack, browse only; the signed-out notice needs an expired session) | `d889dfd` |
| UP2 large-font layouts: `DetailRow`'s label and value both shrink; `ReviewCard`'s date wraps under the stars (`rowGap` `xs`); Working hours shows a day's hours as `supporting` (a second line, as the Account's rows; visible at every size); "Request sent" and "Thanks for your review" scroll when taller than the screen; `Typography` `maxFontSizeMultiplier?`, used only by `Avatar`'s initials (1.3, decision B) | built; phone check pending (font at maximum, browse only; the success screens need a write) | `39e3f2a` |
| UP3 text colours by role: primary text in `text.heading` (`SelectRow`'s options, both job descriptions, the AI explanation on both sides and in the intake, the next visit's and the current time's range, a time shown as text, the profile's trade names); supporting text in `textMuted.default` (the provider's directions, the intake's "This problem has been booked."). Left: the auth headlines (`text.secondary`, screen titles), `DiagnosisCard`'s facts (UP10), the booking summary (UP9) | built; phone check pending (browse only) | `71b59e4` |
| UP4 pull-to-refresh: `ui/RefreshControl` (the spinner in `primary.default`, decision A) on `Page`, ProviderList, JobList, JobsEmpty, Notifications; Home pulls its three loads (trades, notifications, jobs) on `jobsStore.pull`. Fix 2026-11-17: the wrapper dropped the `children` and `style` that Android's `ScrollView` clones into it, so every pulled screen was blank above the tab bar; it now forwards both (`docs/decisions.md`, "Primitives") | built; fix seen on the phone (2026-11-17: the screens show again); the pull's blue spinner still to check. A regression test (`RefreshControl.test.tsx`) checks the two props reach the native control; an audit of the other primitives found no other dropped injection | `cf4142c`, fix `f10b17b` |
| UP5 states: ProviderTrades' empty list is an `ErrorState` with "Try again" (signup can't go on without a trade); Reschedule's two full-screen states get the calendar icon and "Back to the job" (the can't-move copy drops "Go back to see the job."); the provider's failed photo load is a `Notice`, not the empty line's muted text; SessionError falls back to "We couldn't restore your session. Try again."; `SlotFormFooter`'s "Pick a time above." in `bodySmall`; the review form opens with the provider's `ProfileHeader` (name, trade) when the job is held, and asks "How was the job?" | built; phone check pending (browse only; the paused-provider state needs a write on live) | `0caad60` |
| UP5b the customer's failed photo load: the job screen's Photos card shows when the load failed with no photos held, with the error as a `Notice` (as the provider's since UP5); held photos stay without the error on a failed reload; empty stays hidden | built; phone check pending (browse only) | `35fbbf3` |
| UP6 job screens aligned: `shared/WhereSection` on both job screens (the address after its icon, the directions muted, the customer's "Pinned on the map", the provider's map and Directions); Urgent as the job card's red `MetaRow` there and in the AI diagnosis; the customer's status band and next step grouped at `sm`, as the provider's; `Notice` `tone` `warning` (tokens `status.warning` #ED6C02 and `status.warningInk` #663C00, decision C) on the safety note in the diagnosis and the intake | built; phone check pending (browse only) | `d23b929` |
| UP7 provider rhythm: `FormScrollView` `align` (`'top'`: the page's padding and `lg` between groups, from the top; `'center'` kept for sign-in) on Quote, Parts (the part cards listed at `sm`), Trades and rates, and Your details; Working hours' "Save hours" and its error in a `Footer`; the follow-up's "How long is the visit?" as a field label (`labelSmall`, as `TextInput`'s); Reviews titled by a `HeaderBand`, as the Jobs tab; the provider's Account groups titled "Work" and "Details" (overline, as the customer's); Your details drops the name placeholder and gives the phone format as helper text | built; phone check pending (browse only; the forms' saves are writes) | `d5b1f0c` |
| UP8 copy (E): one vocabulary for not accepting, the switch "Accepting new jobs", Home's card (no "Closed" stamp), the follow-up and the provider's new time "Not accepting new jobs. Customers can't book you right now." with "Open Account", the customer's "isn't accepting" and "Not accepting new jobs right now."; the empty jobs line "Customers can't book you right now."; Welcome "Your home, fixed fast." with "I need a provider" / "I'm a provider"; "log in"; "Experience & specialities"; "Send review"; "{name} will reply with a quote."; "Mark all as read" in the Notifications header's right (M3's top app bar action). "Closed" kept for a closed day in Working hours; no label on Your details' card (the header names it) | built; phone check pending (browse only; the review form and booking success need a write) | `0501195` |
| UP9 Booking summary as `DetailRow`s with `Avatar` (26:9583 from the PNG, FD): `screens/customer/BookingSummaryCard` (the provider's `Avatar` `sm` and name in `label`, the trade in `titleSmall`, then the rows, at `sm`), on the booking form (Day, Time, Length) and on "Request sent" (Day, Time, Address from the server's 201, "Pinned on the map"); no divider (`ui/` has none), no total (the price comes with the quote), `DetailRow` at the job screens' sizes | built; phone check pending (the form browse only; "Request sent" needs a booking, a write on live) | `76a1a7a` |
| FX1 FD's three drift rows (PNG estimates): the provider card's name `label` 15 → `titleSmall` 17 (24:3300); the onboarding slide's title `headline` 24 → `title` 19 (23:641); the welcome tagline `title` 19/600 → `body` 15/400 muted (23:641 reads ~13; 15 chosen by Mahmoud, a departure) | built; phone check pending (browse only, signed out for onboarding) | — |
| UP10 the intake diagnosis as `DiagnosisSection`: the intake's result is the job screens' "AI diagnosis" card (confidence as a `DetailRow`, not a coloured band, so a suggestion doesn't read as settled; Urgent as the red `MetaRow`), with its parts and actions inside (`children`); one primary button and the rest as links: Find providers, then Change trade and Diagnose again; "Choose the trade" is the primary button when there's no trade or no result, with Diagnose again or Try again as a link; the note and title are a polite live region on every side; `confidenceTone` removed | built; phone check pending (needs an intake diagnosis, a write on live) | `9b99827` |
| UP11 auth forms: `TextInput` `revealable` (with `secureTextEntry`, a Show/Hide password button at the end of the field; the border moves to a box around the input, the same size, decision D) on Login's and both Signup passwords; Signup's full name and phone autofill (`name`, `tel`) and capitalised words; provider signup's two steps as `ProgressSteps` (Signup step 1, Trades step 2, the page-dot style as onboarding's); ProviderTrades on `Page`, from the top; Signup's header otherwise as it was | built; phone check pending (signed out, browse only; creating an account is a write) | `6bd196c` |

## UI pass 3: the AI experience and the whole app (research approved 2026-11-17)

Research, sources and the proposals: `docs/ui-research-3-2026-11-17.md` (R1–R7). Approved
2026-11-17: all steps, in the doc's order, two steps per commit; the copy as the doc proposes.
HX approved 2026-11-17 (`expo-haptics`, a new EAS build). Server asks (written up for
Mahmoud in `docs/server-asks-2026-11-17.md`, S1–S4), not built: the AI asking
clarifying questions back, a diagnosis rating, a star histogram, jobs completed. R6 found
nothing to fix; R4 is in AI2 and AI5; R1 keeps the Jobs band as it is.

| Step | Status | Commit |
|---|---|---|
| AI1 the AI as an author: `ChatBubble` `author?` (an icon and a name above the message), the AI's messages "Fixify AI" with the filled `sparkles` in `primary.default` (the outline is Cleaning's trade icon, so not that one); the result read once: the intake's card drops the explanation the AI's message already gives (`DiagnosisSection` `showsExplanation`), as does the no-trade card | built; phone check pending (needs an intake diagnosis, a write on live) | — |
| AI4 confidence with what to do: `lib/confidence` `confidenceGuidance` (with tests), `IntakeStore.diagnosisGuidance`, under the intake's title: high "Fairly sure, from what you sent.", medium "A likely cause. A close-up photo could make it clearer.", low "Not sure yet. Add a close-up or more detail, then diagnose again." (at the cap, medium and low "… Your provider checks it on site."); the Confidence row stays everywhere. On all three diagnosis cards: the trade's `IconBadge` beside the title, the safety note first, "Kind of job" (`lib/serviceType`) | built; phone check pending (the job screens browse only; the intake needs a write) | `21f55db` (with AI1) |
| AI3 the wait as the AI's reply on its way: a "Fixify AI" `ChatBubble` with `pending` (a small spinner after the name; `Spinner` `size`, `ChatBubble` `time?`) in place of the pending card, saying what it reads from real counts (`lib/intakeText` `readingLine`, `IntakeStore.analysisReadingLine`: "Reading your 2 messages and 3 photos. This usually takes 10–20 seconds.") and, from 25 s, "Taking a little longer than usual." (`analysisIsSlow`, with tests); a polite live region; "Choose the trade myself" stays under it | built; phone check pending (needs an intake diagnosis, a write on live) | — |
| AI2 the empty intake as a guide (`screens/customer/IntakeGuide`): the AI's badge, "Tell us what's wrong", "Say where it is, since when, and what you see or hear. Fixify AI suggests the trade."; two photo tips ("One photo of the whole area", "One close-up of the problem"); "Or start with" four opening lines as `Chip` `selection="action"` (new: read as buttons, never checked), a tap fills the composer, hidden once a draft starts (`IntakeStore.showsStarters`, with tests); a tap also puts the cursor in the composer (with AI5's `inputRef`) | built; phone check pending (browse only: don't send) | `9131c8c` (with AI3) |
| AI5 next moves under the intake's result, while diagnosing again is possible: "Add a close-up" (the camera; off at the photo limit) and "Add more detail" (the cursor in the composer, `ChatComposer` `inputRef`), as `Chip` `selection="action"` in a `ChipRow` "Improve the diagnosis"; on a low read they come before Find providers, otherwise after it | built; phone check pending (needs an intake diagnosis, a write on live) | `a8fef9d` (with P1) |
| P1 `ui/StatusSteps` (new): four labelled segments under the status band on both job screens, Requested, Booked, In progress, Done (`lib/jobStatus` `JOB_STEPS`, `jobStep`, with tests); behind it filled with a check, the current one filled with its label in brand blue, ahead grey; "Step 2 of 4, Booked" to a screen reader; a completed job has all four checked; none on a rejected or cancelled job | built; phone check pending (browse only; watch the labels at the largest font) | `a8fef9d` (with AI5) |
| H1 customer Home (the doc misread Home, whose hero field already opens the intake). Built in `7b2fb08` as an `AiEntryCard` replacing the banner; then Mahmoud kept the banner (2026-11-17): the design's banner, same photo and card, now speaks for the AI and opens the intake as the hero's field does (`openIntake`), always shown, under the up-next card when one shows: "Fixify AI" with `sparkles`, "Not sure who to call?", "Describe it or send a photo, and we'll suggest the trade.", a chevron, the ripple. `ui/Banner` gains `label?`, `supporting?`, `onPress?` with `accessibilityLabel`; `AiEntryCard` removed. Settles the Later line on the Jobs band: it stays as it is | built; phone check pending (browse only) | `7b2fb08`, then `b1b47c9` |
| H3 the AI banner's room and the job stepper (review approved 2026-11-17, UI only; Mahmoud: the banner's text "compact", the steps "ugly"): `ui/Banner`'s photo keeps a fixed `banner.height` at the card's foot (stretched to the card it widened as the copy wrapped, squeezing the copy further), `spacing.sm` between copy and photo, the text in `titleSmall`, and a new `action?` before the chevron, "Ask Fixify AI" on Home; `ui/StatusSteps` becomes a horizontal stepper: `iconSizes.lg` dots on `progressHeight` lines, labels centred under them, done a blue dot with a check and a muted label, current a blue dot marked with an inner dot and a blue label, ahead an empty ring (departure: there is no stepper in the design); the status group on both job screens spaced `md` | built; Mahmoud's OK to commit (2026-11-18) | — |
| T1 the provider profile's rating stat with its count ("4.8" over "12 reviews", was "Rating"); with no rating, "New" over "On Fixify" instead of no stat | built; phone check pending (browse only) | `7b2fb08` (with H1) |
| H2 provider home: today's visit, under way or next, as the customer's up-next card above the tabs (`UpNextCard` moves to `screens/shared/` with a `role`: the second screen that needs it); `JobsStore.nextVisitOn(day)` (the job under way, else the soonest visit that day, with tests; shares `visitsOn`'s filter); none on a day without visits; a new time waiting on the provider turns it "Needs you", as on the customer's | built; phone check pending (browse only; needs a visit booked for today) | `afc0839` |
| HX haptics (approved 2026-11-17): `expo-haptics` ~57.0.3, `lib/haptics` `confirmHaptic` (Android's `CONFIRM`, loaded on first call so an older build still starts; the catch in `docs/decisions.md`), fired by the stores only after the server confirmed: quote accepted (`JobStore.acceptQuote`), job completed and marked paid (`ProviderJobStore`), the diagnosis arriving while pending (`IntakeStore.load`) | built — jest (the existing tests pass; the calls themselves untested); needs a new EAS dev build, then the phone check (the writes need a yes on live) | `e13a91c` |

## Showcase and quality (approved 2026-11-20; each step planned and approved on its own)

From the 2026-11-20 review and quality research (lint rules enforcing CLAUDE.md, a contrast
test, a Claude Code hook, auth and onboarding tests). Order: BA1 → lint rules → contrast test
→ completed-job record → hook → auth tests; the phone-check backlog runs alongside (E2b in the
Maestro session).

| Step | Status | Commit |
|---|---|---|
| LR1 lint rules for CLAUDE.md (approved 2026-11-20): typed linting; `no-floating-promises` (30 calls in source and 3 in tests marked `void` after auditing every action they reach), `no-misused-promises` with `attributes: false` (the 9 confirm handlers marked `void`), `switch-exhaustiveness-check` with no `default` counted (the 3 switches list every status), `no-explicit-any`, `ban-ts-comment`, `fetch`, time parsing, hex colours, style literals, `Pressable` labels and raw RN UI in screens; the splash calls' deliberate catches; the never-reject rule in CLAUDE.md and `docs/decisions.md` "Lint" | built — tsc, lint, jest; each rule proved to fire by a one-time probe run (2026-11-20, nothing kept); nothing visible changes | `8983554` |
| OB0 the AI's observations (server `18bcbbd`, prompt v5): `IntakeDiagnosis` `observations` and `missingInfo` (typed, not shown: its ask ends the AI's message); `MISSING_INFO_KIND`; `lib/diagnosis` `isWellFormedDiagnosis` (with tests), now also checked by `IntakeStore.load`, which stored the diagnosis unchecked; "What it noticed" on every diagnosis card, after the safety note; `docs/server-contract.md`. `18bcbbd` is live (Mahmoud, 2026-11-20) | built — tsc, lint, jest; phone check pending (a diagnosis from v5 on `fixify_verify`, a write) | `c25092c` |
| SH1 share data layer (plan approved 2026-11-20): `react-native-view-shot` 5.1.0 and `expo-sharing` ~57.0.26 (its config plugin in `app.json`; a new EAS dev build); `lib/share` `shareImageOrText` (the view as a PNG through the share sheet, the text through RN `Share` when it can't be captured or the phone can't share a file; both libraries loaded on the first call, as `lib/haptics`); `lib/diagnosisText` `shareText`; `DiagnosisShareStore` (open only for the session it was opened on, the photo off on every open, Share off until the photo has loaded, never rejects); tests for the store and the text; `docs/decisions.md` | built — tsc, lint, jest; nothing visible until SH2 | `c2b4182` |
| SH2 the share sheet and card (plan approved 2026-11-21): "Share diagnosis" as a link under the intake's result (`DiagnosisCard` `onShare`, only when `canShare`); `screens/customer/ShareDiagnosisSheet` ("Share the diagnosis": the preview, which is the captured view, read by TalkBack as one item "Share preview: …" from the store's `previewLabel`; "Include your photo", "It shows the inside of your home", only with a photo; Share and its error in the footer); `screens/customer/DiagnosisShareCard` (a flat card on a white capture margin, so the image has no transparent corners: the `md` logo, no `sm` token (Mahmoud), the title in `title`, the trade's `IconBadge` with the kind of job or "Trade not decided", up to 4 observations, the photo at 4:3 under a `Skeleton` until it loads, the disclaimer; borrows "Tasker's Profile.png"); a photo that fails to load turns itself off with a notice (`DiagnosisShareStore.photoFailed`, `photoError`, cleared by open and the toggle; with tests); `ui/Sheet` `scrollable` (the content scrolls under the title, the sheet drags by its header) and `footer`; `ui/Skeleton` `photo` | built — tsc, lint, jest; phone check pending (the new EAS dev build and a fresh diagnosis, a write) | `2348c69` |
| RV1 the result revealed, plus the Book haptic (plan approved 2026-11-21): `IntakeStore.justDiagnosed` (set where the diagnosis haptic fires, on pending → done only; cleared on leaving the chat and on starting over; with tests); `DiagnosisSection` `reveal` (off on the job screens): a fresh result's observations enter one at a time (`lib/motion` `revealEntering`, `REVEAL_STAGGER` 80 ms after a 260 ms fade, at once with reduce motion); only the observations, the rest appear as before (Mahmoud); `BookingFormStore.submit` `confirmHaptic()` after the 201 only (with tests); `lib/haptics` and `docs/decisions.md`: five moments. Kept: the waiting line's real counts; no share haptic (Android never says a share was sent) | built — tsc, lint, jest; phone check pending (the new EAS dev build; a fresh diagnosis and a booking are writes) | `7dc0f4f` |
| BA1 before and after: `ui/PhotoCompare` (new; the first before and the newest after photo over each other in a 4:3 frame, a white divider with a round handle, dragged sideways, "Before" and "After" on `surface.overlay` pills; TalkBack reads a slider, a swipe moves it 10%); approved move: the divider eases to 35% and back once as the card appears (`lib/motion` `COMPARE_HINT`, skipped with reduce motion); `JobPhotosStore.comparePair` (with tests); `JobPhotoGroups` shows it above the grids on both job screens; tokens `surface.overlay` (55% black, 4.7:1 for white text over white) and `photoCompare` (`aspectRatio` 4:3, `divider` 2); the app's one `GestureHandlerRootView` in the root layout | built — tsc, lint, jest; phone check pending (browse only: a job with before and after photos) | `103849c` |
| CT1 contrast test (approved 2026-11-21): `src/theme/contrast.test.ts`, WCAG 2.2 AA for the colour pairs the primitives draw, listed by hand with where each is drawn: 20 text pairs at 4.5:1, 5 indicators at 3:1, white on `surface.overlay` over a white photo; three known failures checked to still fail (so a fix must move them up): the bell's unread dot (`status.success` on `primary.deep`, 2.8:1), the empty star (`textMuted.disabled`, 1.6:1), the onboarding's current step (`secondary.default` on white, 2.9:1); WCAG's exemptions in a comment (disabled, decoration, a dot whose label or bold text says the same). Next (approved): the bell's dot ringed in white, as `IconBadge`'s, and the empty star in `textMuted.faint` (3.4:1); the current step not yet decided | built — tsc, lint, jest (56 suites, 1132 tests); nothing visible changes | `ec948a2` |
| CT2 the three contrast failures fixed (UI only, approved 2026-11-21): `NotificationBell`'s unread dot ringed in white, as `IconBadge`'s (the ring 7.7:1 on `primary.deep`); `Stars`' empty star `textMuted.faint` (3.4:1, as `StarInput`'s); `ProgressSteps`' current step `secondary.dark` (4.2:1; departs from the design's `secondary.default`); the test's known failures removed, the three in its passing rows | built; phone check pending (browse only) | `2f312fc` |
| CR1 the completed-job record (approved 2026-11-21, option A: the server sends `hasReview` only, not the review's stars or comment): `lib/jobStatus` `jobRecord` (completed and paid, with both dates and the agreed price; with tests); `JobStore.record`, `ProviderJobStore.record`; `screens/shared/JobRecordCard` ("Job record": Done, Visits, Agreed price, Paid in cash, the before and after slider) in place of the next-step card on both job screens; the customer's "You reviewed this job" or "How did {name} do?" with Leave a review, the provider's "The customer left a review"; the Photos card drops its slider while the record shows it (`JobPhotosSection` `showsCompare`); the quote and Price cards stay as the breakdown. Completed but unpaid stays as it was | built — tsc, lint, jest; phone check pending (a completed, paid job: a write on live) | `fcf88be` |
| SN1 the safety note in what is shared (from Later, approved 2026-11-21): `shareText` adds "Safety: {note}" after the trade line (labelled, as plain text has no warning colour; the preview's TalkBack label gets it too); `DiagnosisShareCard` shows it as a warning `Notice` before what the AI noticed, where the job screens put it; with a test. Closed from Later with no change: `TextInput`'s field label stays `text.primary` (the sign-in fields in "Signup + Onboarding.png" are dark, a PNG estimate; the reference's muted labels are label/value rows). `ChipRow`'s set name moves to the TalkBack check | built — tsc, lint, jest; phone check pending (a fresh diagnosis with a safety note, shared as image and as text: a write) | `a605020` |
| DX1 the diagnosis card's room (UI only, approved 2026-11-21, from Mahmoud's phone: "so compact"): `DiagnosisSection`'s parts as groups `spacing.md` apart, `spacing.sm` inside (the heading, the safety note, what it noticed, the facts, the explanation, the intake's parts and actions); Urgent under the title, on the job screens too; `DiagnosisCard` leaves out "Parts it may need" on a low read (Mahmoud); `ui/MetaRow`'s icon beside the first line of a wrapped text (every `MetaRow`). Next, approved: H2, Home's field searches trades and the banner stays the one way into the AI (option c; H2a matching and store, H2b `ui/SearchField` and the search screen, after reading M3's search page) | built — tsc, lint, jest; phone check pending (browse only: a job's diagnosis) | `46350fa` |
| H2a trade search, matching and store (approved 2026-11-21): `lib/tradeSearch` `TRADE_KEYWORDS` (everyday words per seeded trade, approved by Mahmoud, with "kahrabje" and "sangare"; "water heater" leads to both Electrician and Plumber; a later trade by name only) and `matchTrades` (case and spaces ignored; a name or word containing what was typed, or each word of a keyword starting a typed word, so a sentence works and "replace" doesn't find AC; by name first, then by word, in the server's order; nothing typed, every trade); `TradeSearchStore` (`query`, `results` from the loaded trades, cleared on sign-out); with tests. M3's search pages returned no content (2026-11-21); Android's search bar docs: a leading search icon, "Search <things>" | built — tsc, lint, jest; nothing visible until H2b | `3b3bf14` |
| H2b the trade search screen (approved 2026-11-21): `ui/SearchField` (new: the hero field's pill taking text, a search glyph, focused on open, "Clear search" once there is text, brand-blue edge while focused); `HeroHeader` `fieldIcon`; Home's field "Search trades, e.g. plumber" opens `/search` ("Find a trade") with a fresh query, and the banner stays Home's one way into the AI; `TradeSearchScreen` (every trade until something is typed, then the matches as a `ListGroup` opening that trade's providers; the trades' error, loading and empty states; no match: "No trade matches …" with Ask Fixify AI); `screens/customer/openIntake` shared by Home and the search. Not taken (Mahmoud): the typed text carried into the intake, a link to the AI under matches | built — tsc, lint, jest; phone check pending (browse only) | `70ee52c` |
| HK1 Claude Code hooks (approved 2026-11-21): `.claude/hooks/guard.mjs` before a shell command, Edit or Write (refuses branch moves, any push, writes into `fixify-server`, `.env*` edits, shell writes into `src/`; quoted text skipped) and `.claude/hooks/check-file.mjs` after an Edit or Write of `src/**/*.ts(x)` (prettier and eslint on that file, failures fed back); `.claude/settings.json`; `docs/decisions.md` "Hooks". About 10 s per source edit | built — the guard against 28 refuse and allow cases (all as expected) and live in this session (a probe `.env` write refused); the check on a clean file (passes, 10.6 s), a probe file with bad formatting and `any` (both reported, probe deleted) and a non-source file (skipped); nothing in the app changes | `18d8226` |
| AT1 auth tests (approved 2026-11-21, one commit): `AuthStore.test.ts` +9 (login and register save the token and sign in, an earlier notice cleared; a failed login or an unsaved token leaves nobody signed in; logout with a failed `clearToken` still signs out, with its notice; a 401 with nobody signed in does nothing; `refreshUser`'s error and `clearError`, its 401); new `OnboardingStore.test.ts` (stored role and completion, an unknown role, unreadable storage never hangs, a failed write keeps the session's state), `LoginFormStore.test.ts` (errors after submit, the email trimmed, the password as typed, cleared on success, kept on failure, `clearPassword`) and `SignupFormStore.test.ts` (account type, password limits 7/8/72/73, errors after submit, customer registered trimmed, provider via the trades step, passwords kept once coming back from it, trades required and sent). ~496 against ~320 (over 50%, reported; Mahmoud: commit as is). No store bug found; no source changes | built — tsc, lint, jest (61 suites, 1192 tests); nothing visible changes | `4a13845` |

## Photo boxes (server `f6ffb2f`, prompt v8, live; approved 2026-11-21, option A)

Where each observation was seen: a row of "What it noticed" seen in a photo opens that photo
full screen with the AI's box drawn on it. Two steps.

| Step | Status | Commit |
|---|---|---|
| PB1 data and logic: `api/intake` `PhotoBox`, `ObservationPhoto`, `IntakeDiagnosis.observationPhotos` (optional); `lib/diagnosis` `observationViews` (each observation with its photo and box, or plain text when the field is missing, its length differs, the box can't be drawn or the photo isn't the session's; `isWellFormedDiagnosis` unchanged, so a hint never fails a diagnosis); `observations` on `IntakeStore`, `JobStore` and `ProviderJobStore`, from the customer's photos; with tests. ~75 code / ~95 tests against ~75 / ~70 | built — tsc, lint, jest (61 suites, 1206 tests); nothing visible until PB2 | `513dbff` |
| PB2 the box on the photo: `ui/PhotoViewer` `box` and `caption` (drawn on the photo as shown, zooming with it); `ui/ObservationRow` (new: an icon before the text; with a spot, a button with "See in photo" under the text); token `photoBox.stroke`; `DiagnosisSection` takes the views, observations as body text 8pt apart, its groups 24pt apart (revised after the phone look: the trailing icon wasn't seen as tappable, the card too compact); caption label "Where the AI looked. A suggestion, not a finding."; TalkBack "{observation}. Show where in your photo" (the provider: "in the customer's photo"). ~250 against ~130 + ~20 for the revision (over 50%, reported) | built — tsc, lint, jest (61 suites, 1206 tests), prettier; checked on the phone, no bugs (Mahmoud, 2026-11-21) | `1323b46` |
| PB3 the diagnosis card reads as a result (approved 2026-11-21, after the phone look): note "AI suggestion · confirmed on site"; the confidence in words under the title on the intake (`lib/confidence` `confidenceLine`), the Confidence row kept on the job screens; trade, kind of job and time on site as one wrapping strip (`screens/shared/DiagnosisFacts`, new) instead of four label/value rows; parts quantity first ("2 × Rubber washers", `lib/diagnosisText` `partLine`); on a medium or low read while it can diagnose again, the AI asks for a close-up or more detail as its own message under the card, "Add a close-up" and "Add more detail" as quick replies (`confidenceAsk`, `IntakeStore.diagnosisAsk`; written by the app, not stored on the server), none on a high read. AI history: none on the server (no session list, a re-run overwrites the diagnosis); the job is the history, a leave confirm for an unbooked diagnosis is the next step. ~170 code (DiagnosisCard mostly re-indented) / ~29 tests against ~110 / ~25 (over 50%, reported) | built — tsc, lint, jest (61 suites, 1209 tests), prettier; checked on the phone, no bugs, the links under the card scroll clear of the composer (Mahmoud, 2026-11-21) | `b0333b2` |
| IN1 a new problem from an unbooked intake (approved 2026-11-21; replaces the planned leave confirm: leaving the intake loses nothing, the shared store keeps the session until sign-out or `startNew`, but an unbooked conversation had no way to a new problem): `IntakeStore.canStartOver` (a session, not booked; with tests); "New problem" at the end of the intake's top app bar, `confirmDestructive` "Start a new problem?" / "This conversation and its diagnosis won't be kept." / "Start new" / "Keep this one", then `startNew`. ~32 code / ~19 tests against ~35 / ~15 | built — tsc, lint, jest (61 suites, 1211 tests), prettier; checked on the phone, no bugs (Mahmoud, 2026-11-21) | `82b2cd3` |
| IN1b "New problem" as a top-bar icon (approved 2026-11-21: the text button beside the title looked wrong): `ui/IconButton` `variant` `'floating'` (default, the map's) or `'plain'` (no fill or edge, in the back arrow's `text.heading`); the intake's action is a plain `create-outline` icon, TalkBack "New problem". ~31 against ~15 | built — tsc, lint, prettier; checked on the phone, no bugs (Mahmoud, 2026-11-21) | `b8ab9a3` |
| IN2 an unbooked intake survives the app closing (approved 2026-11-21, from Later): the first send keeps the session id through `lib/storage` (`intake.sessionId`); the first focus with no session reads it back once and loads it; `reset` (New problem, sign-out, every 401) removes it; a `NOT_FOUND` on any session load starts a fresh conversation (a kept id from someone signed out, or a session gone); unreadable storage starts fresh; a send while the id is read wins; with tests; `docs/decisions.md` "Deliberate catches". ~55 code / ~86 tests against ~45 / ~60 (tests over 50%, reported) | built — tsc, lint, jest (61 suites, 1217 tests), prettier; checked on the phone, no bugs (Mahmoud, 2026-11-21) | `86d0b1c` |

## Where the last session stopped (2026-11-17)

Last commit: see `git log`. The UI pass is built (UP1–UP8, UP5b, UP10, UP11, `d889dfd` …
`0501195`); UP9 waits for node 26:9583. Then six Later items, one commit each (LT1–LT6, listed
under "Phone checks owed"), and UI pass 3 (above). The phone is always on the deployed server, browse only: flows that
write stay jest-only without Mahmoud's yes on live. Owed from 2026-11-15 on the release APK:
the app reaches live, J1's photos and diagnosis, the still map (does the credit pill wrap to
two lines and crowd the pin, from M3), the picker and "Use my location", U5r's cards and
header. Owed: 5 Figma diff rows under the foundation pass, once the API's 429 lifts (about
2026-11-19). Left alone by Mahmoud's call: the unformatted md/config files and the CRLF
warnings from `format:check`. The 2026-11-07 handoff and its open items are in
`docs/progress-archive.md`.

### Phone checks owed

- E1 Maestro automation (initial, 2026-11-17): `.maestro/` flows 01–06 for the checks below,
  `npm run automation` (`run-all.sh`, values from the gitignored `.maestro/.env.local`, the live guard, output in `e2e-output/`).
  E1 session reuse and fixes (2026-11-18): a full run passes, 01–04 and 06 in 8 m 16 s with one
  login per account; `-- 01 02 03` in 3 m 39 s with one login; `-- 05` and `-- 99` refused.
  Hand cases (Ctrl+C then rerun, a second run, a locked phone): passed (Mahmoud, 2026-11-18). Flow 05 is left out of the run (Mahmoud,
  2026-11-17): it needs a paused Elie and a job under way, both writes on live. TalkBack checks (L1, L5,
  UP1) still need a human.
- E2 Maestro flows for the whole app (2026-11-18): the browse half (E2a) is done, flows 07
  customer more and 08 provider more plus the tidy-up (the Completed-card pick, sections checked
  before scrolling past them, `subflows/open-provider-profile`, three-slash links, required values
  from the flows that run); `-- 01 02 03 07 08` passed 5/5 in 6 m 31 s with one login per
  account. E2b, the write half, is planned and approved but not built (Later).
  E2c guard and flow fixes (2026-11-20): the guard covers every tap command, variable labels
  and `pressKey` (five bad flows refused); 04 and 07 wait for the job list before the first
  screenshot; 05's link has three slashes; 07 drops a repeated check. Full run: pending (no
  phone attached).
  E2b-1 the write path's first half (2026-11-20, on live): `-- --write` runs the cleanup and W1
  (intake → diagnosis → `MAESTRO_BOOK_PROVIDER` → booking, tagged); `-- --clean` the cleanup
  alone. Guards checked offline (write labels outside `write/` and unlisted ones inside it
  refused, accounts not in `MAESTRO_WRITE_ACCOUNTS` refused, `--write 01` refused). Phone runs:
  `--write` passed (2026-11-21, after E3g and LB1); `--clean` and a browse run pending.
  E2b-2 the write path's second half (2026-11-20, on live): W2 quote, W3 accept, W4 start,
  complete and paid, W5 review; each part checks the job's state first and skips a write
  already done. Guards checked offline (`Mark paid`, `Send quote` refused in browse flows,
  `Decline` refused in `write/`). Phone runs: `--write` passed in full (2026-11-21, 14 m 52 s); a browse run pending.
  E3 the rest of the Maestro coverage (planned and approved 2026-11-20): E3a the run tag
  tappable in `write/` only (done; a `flows/` tap on it refused); E3b flow 09 customer forms
  (district, edit details, the booking pin); E3c flow 10 provider forms (district, a day's and
  a time's hours, the profile edit, activity); E3d W3b in the write run: Elie paused for about
  2 minutes (approved) for flow 05's checks (LT2, LT5's label) and the booked job's forms, then
  resumed, with a resume at the start of every write and clean run; flow 05 goes.
  E3f write-path hardening (2026-11-20, approved): the cleanup skips a job already cancelled,
  W3's accept checked by "Accept" gone, W2–W5 scroll to the run's card, `ensure-customer` skips
  its 15 s scroll off a customer screen. Phone run: passed with E2b's (2026-11-21).
  E3g the accepting switch read from its line (2026-11-21, approved): the first two `--write`
  runs turned Elie off and failed, because `checked: false` also matched the title's own node,
  which always reads unchecked; `resume-accepting` and W3b now tap only on the saved line
  ("Turn on to show in search" or "Turn off to hide from search") and wait for the other one.
  LB1 expo-router's dev warning hidden (2026-11-21, approved, option 1): the third run stopped
  at W3, the red toast "Can't perform a React state update on a component that hasn't mounted
  yet" (expo-router 57's `useLinking` on a start from a link, expo/expo#50282) over the tab
  bar; `LogBox.ignoreLogs` for that text in the root layout until SDK 58 (`docs/decisions.md`).
  The fourth run passed in full, but the warning didn't fire in it, so the hiding itself is
  unseen on the phone.
  DM1 demo prep (2026-11-22, approved): `docs/demo/seed-stage.sql` (idempotent: it clears, then
  inserts) and `cleanup-stage.sql`, run by Mahmoud in Workbench on live. Stage accounts with ids
  `00000000-0000-4000-9000-…` and emails `@stage.fixify`, password Demo1234!: customer Nour
  Khalil, plumber Georges Abi Nader (Mon–Sat 08–18), four more Beirut plumbers, five past
  customers. That gives 20 past jobs with reviews, Georges 4.83 over 6. One in-progress water
  heater job for Nour and Georges: two visits (the first moved and done, a follow-up booked
  2 days out), a revised price with its reason, and a full timeline. Dates are relative to
  CURDATE(). `docs/demo/demo-script.md` is the 6-minute script, built on the app's real labels;
  every device switch starts with a pull down, because screens refetch on focus and pull only.
  Checked on `fixify_verify`: the seed ran twice with the same counts; over the API, the Plumber
  list "Top rated" has Georges first, the job shows 2 visits and the revised price with its
  reason, the timeline has 9 events, and Nour has 2 unread; the cleanup brings the counts back
  to where they started. Not checked: the seed on live, and the script on the devices.
  R1 README rewritten (2026-11-23, approved; first of the readability review's six items): the
  Expo template replaced with setup, configuration, running on `fixify_verify` and the phone,
  the checks, the folder layout, both roles' flows and links to the other docs.
  R2 server references by symbol (2026-11-23, approved): every fixify-server `file.ts:NN` in
  client comments (212 across 27 files, 11 past the end of their file after the server split
  `requests.ts`) now names the function or constant; three comments corrected to the server:
  booking refuses an overlapping time (409 TIME_OVERLAP), the issue card is read by either
  party, a non-party gets 403. CLAUDE.md: the "Server references" rule. Not changed:
  `AddFollowUpVisitResponse` types `items`, which the server doesn't send (unused).
  R3 project history out of comments (2026-11-23, approved): approval dates, step ids (V7, M1b,
  BA1, C1-5 …), "decision A/C" and critique labels removed from about 105 comment lines in 49
  files, each keeping its reason; Figma frame and PNG names, WCAG and M3 references kept.
  R4 logic tidy (2026-11-23, approved): the response validators (`isWellFormedVisit`,
  `isWellFormedRequest`, `isWellFormedBrief`) moved unchanged from JobsStore to
  `lib/requestShape.ts`; JobStore's `slotTaken` set from the error (`isSlotTakenError`: 409
  CONFLICT on accept), no longer by comparing message text. The review's photo-mapping item was
  dropped: `photoSource` carries the token and must not be cached in a computed.
  R5 docs tidy (2026-11-23, approved): `Database.md` and `db schema.md` deleted (stale copies of
  the server's `schema.sql`, already disagreeing); `Fixify-project.md` and the capstone proposal
  moved to `docs/archive/`, PRODUCT.md's links updated; `docs/README.md` marks the current docs
  and the dated history; the README links both. `docs/watch.md`'s timeout item corrected: a
  retried booking at the same time is now refused (409 TIME_OVERLAP), not duplicated.
  R5b (2026-11-23, approved): `.prettierrc` `endOfLine: auto`, so `format:check` passes on a
  Windows checkout (`core.autocrlf=true` writes CRLF); `AddFollowUpVisitResponse` no longer
  types `items`, which the server doesn't send.
  E3b flow 09 customer forms (2026-11-20): the district picker, "Your details", the booking
  map pin, looking only; in `config.yaml` after 07. Guards pass; phone run: pending.
  E3c flow 10 provider forms (2026-11-20): the district list, a working-hours time picker or a
  day's hours, "Your details", looking only; in `config.yaml` after 08. Guards pass; phone run:
  pending.
  E3d W3b paused provider (2026-11-20, option A): flow 05 deleted; W3b pauses Elie on the run's
  booked job for LT2 (home notice, New time form) and LT5's label, opens the parts form, then
  resumes; `write/resume-accepting` runs first in every write run and in `write/clean.yaml`;
  W3 opens the customer's New time form. Guards pass; phone run: passed (2026-11-21). Still by hand: LT2's
  follow-up form (needs a job under way), LT5 as TalkBack speaks it.
- The UI pass, each as its row says: UP1–UP8, UP5b, UP11 (browse only); UP10 (needs an intake
  diagnosis, a write on live).
- LT1–LT6 are the Later items done 2026-11-17 (their commits say L1–L6; renamed because the
  Next pass already has an L4).
- LT1 ProviderTrades' chips `selection="multiple"` (`a7ff57c`): with TalkBack on, signup's trade
  chips announce as a multiple choice (signed out, browse only).
- LT2 the not-accepting sentence as `lib/providerText` `NOT_ACCEPTING_MESSAGE` (`ab8a76e`): unchanged on
  the provider home's notice, the follow-up form and the provider's new time (needs a paused
  provider, a write on live).
- LT3 `StatusStamp`'s unused `closed` tone dropped (`790856d`): "Available today" on a search result's
  card looks as before (browse only).
- LT4 Booking and the review form on `FormScrollView` `align="top"`, as the provider's forms
  (`5e4be65`): both open from the top with the page's padding, `lg` between groups (was `xl`)
  (browse only up to Send request and Send review).
- LT5 the paused notice's spoken label without the doubled period ("…right now. Open your
  profile to change it") (`b6b2cb0`): TalkBack on the provider home's paused card (needs a
  paused provider, a write on live).
- LT6 `StatusStamp` without its one-value `tone` prop (`88bccd4`): with LT3, "Available today"
  on a search result's card looks as before (browse only).

### Step definitions

- **C1-6 — AI flow.** Analysis polling → diagnosis: the customer edits only the trade, confirms
  urgency at booking, and there are no tags. Matching reuses the C1-2 provider list with the
  diagnosed trade and duration. Booking from the session. A failed analysis or a null category
  leads to the trade picker.
  - C1-6a: analysis + diagnosis card.
  - C1-6b: trade choice, Find providers, booking with `intakeSessionId`.

- **C1-7 — My jobs + job screen.** Adds the Jobs tab. The job screen shows status and visits;
  quote accept/decline (a revised quote shows its price only); cancel; call; "Paid". A 409 on
  accept shows a message only, with no requested-start flow: `CONFLICT` → "This time was just
  taken. Cancel this request and book another time."; `INVALID_TRANSITION` → "This job
  changed. Here's the latest." and a refetch.
  - C1-7a: requests API (list, details, accept, decline, cancel), `JobsStore`, `JobStore`.
  - C1-7b: Jobs tab and job screen.
- **C1-9 — Review.** One star rating and an optional comment, the server's whole review; the
  design's sub-ratings are out.
  - C1-9a: review API, `ReviewFormStore`, `JobStore.canReview`.
  - C1-9b: `ui/StarInput`, the review form, its entry on the job screen.
- **C2 minimal — Provider side in the app:** inbox, job brief + reject, quote, start/complete;
  mark paid if time remains.
- **D (12 Nov):** release APK (the production API is HTTPS, so no cleartext setting), app icon,
  server smoke, pending phone checks.
  - D1: app icon (the wordmark's X-with-check in white on `primary.default`), launcher name
    "Fixify", release APK build checked. The APK is rebuilt on 12 Nov, after the phone fixes,
    and installed only when Mahmoud says.

## Times and reviews (approved 2026-11-23; each step planned and approved on its own)

Time edge cases nobody planned: the server checks "now" only on booking, changing a pending
request's time, accepting a quote, proposing or accepting a new visit time, and adding a
follow-up. It never checks start, complete or cancel times, and nothing expires on its own.
Handled in the client from the server's times and the phone's clock (display only), and asked of
the server in SA. Research (TaskRabbit help, badge guidance from other design systems): late 15
minutes after the booked start; a two-word label with an icon, not colour alone; the way out is
call, then propose a new time or cancel. Late uses `status.warning` (icon) and
`status.warningInk` (text).

| Step | What | Status |
|---|---|---|
| RV1 review cards: a fixed header (date and "Completed job" left, stars right, as in "Tasker's Profile.png"), "No written comment" when there is none, so every card has the same structure; on the provider's reviews and the customer's provider profile | UI only, ~25 lines | done; committed on Mahmoud's go (2026-11-23) |
| SA `docs/server-asks-2026-11-23.md`: S1 `REQUESTED_START_PASSED` on accept; S2 pending requests expire about 24 h past their requested time (cancelled, with an event); S3 whether Start is refused more than a day early | docs only | done |
| T1 a pending request's requested time has passed: both sides told; the customer's Accept becomes "Pick a new time"; the 409 tells "passed" from "taken" | ~60 + tests | done (jest only, no phone check: live accepts only future times) |
| T2 a proposed new time has passed: Accept hidden, "This time has passed", Decline or Withdraw only; the next-step line says the proposed time has passed | ~30 + tests | done (jest only, no phone check: live accepts only future times) |
| T3 running late: a booked visit 15+ minutes past its start, not started: "Running late" on both job screens and lists, next-step lines point to call, a new time or cancel | ~70 + tests | done (jest only; phone check owed) |
| SC1 the server's answers (S1–S3 on `dev` and `fixify_verify`, not live): `REQUESTED_START_PASSED` on accept leads to Pick another time (the clock fallback for a plain `CONFLICT` stays until live has it); on a first quote, "The customer's time has passed…"; `request_expired` reads "Expired: the requested time passed with no booking", no actor; a start refused as too early shows the server's text when the phone's clock puts the visit over 24 h away, else "This job changed" (S4 asks for a distinct code) | ~30 + docs + tests | done (jest only) |
| SC2 the expired band: "Expired" on both job screens when the timeline holds `request_expired` (cancelled is final, so anywhere, not only last); the customer's cancelled or expired request booked from an intake offers "Describe the problem again to book" (`openIntake`: a new session, or the unbooked draft if one is open); rejected requests left out; lists still say Cancelled, and the band reads Cancelled until the timeline loads | ~40 + tests | done (jest only) |
| SC3 drop the clock fallback for a plain `CONFLICT` on accept, once live has S1 | ~3 | waits on live |
| T4 a job in progress over 24 h: the provider is reminded to complete it or add a follow-up | ~30 + tests | done (jest only): a visit under way 24 h past its actual start turns the provider's next-step line blue ("Started <day>, <time>. If the work is done, mark the job complete; if it needs another day, add a follow-up visit."); a new price waiting still leads; job screen only (lists, Home and the customer side not); a running visit is always the only open one (the server finishes it when a follow-up is added) |

## Missed visits and cancelling (approved 2026-11-27; research: TaskRabbit, Thumbtack, Urban Company, Airbnb, Uber; plan `~/.claude/plans/i-want-you-to-deep-honey.md`)

A booked visit never started stayed "Running late" for ever (the 23 Nov Rana/Elie test job, 4 days on). Decided: Start stays (the server allows a late start) but the screen asks; "Missed visit" from the end of the booked window; the provider's "Yes, start it now" is the footer button, relabelled (Mahmoud, 2026-11-27). Server asks S5–S8 (cancel reason, no-show as a reason, provider reliability, a proposal limit) go in a docs step. The demo plan (R1–R8) waits on this.

| Step | What | Status |
|---|---|---|
| M1 missed visit, logic: `lib/jobStatus` `isMissedVisit`, `MISSED_VISIT`, `bookedWindow` ("Mon 23 Nov, 22:30 – 23:30"); `isRunningLate` stops at the window's end; `isMissed` on `JobsStore`, `JobStore`, `ProviderJobStore`; the provider's line "Did this visit happen? It was booked for … and never started.", the customer's "The visit on … wasn't started. If {name} came, ask them to mark it in the app. If not, propose a new time or cancel."; an open new time still leads; Start unchanged | ~60 code / ~130 tests against ~45 / ~70 (over 50%, reported) | built — tsc, lint, prettier, jest (61 suites, 1293 tests); nothing visible until M2 |
| M2 missed visit, UI: `lib/jobStatus` `visitSlip` (Missed visit, Running late or null); the `late` flag becomes `slip` on `VisitRows`, `JobCard`, `UpNextCard` (`JobsStore.slip` replaces `isRunningLate`; `slip()` on both job stores), so the hourglass reads "Missed visit" on cards, both Homes and both job screens; the provider's next-step card turns brand blue on a missed visit (`nextStepTone`) and holds "No, propose a new time" (a `secondary` `Button`, readable on blue), the footer's Start reads "Yes, start it now" (same confirm) | ~60 against ~60 (+40 −69 in source) | built — tsc, lint, prettier, jest (61 suites, 1296 tests); phone check pending |
| CA1 cancel confirm per state, naming the cost and a late notice | ~35 / ~15 | planned |
| CA2 provider's cancel under way asks "Was any work done?" | ~30 | planned |
| SA server asks S5–S8, guide §11.2 | docs | planned |

## Later

Audited against the code 2026-11-15: done, out-of-scope, duplicate and stale lines removed.

- U3's Figma comparison (node 26:9583): the booking summary and "Request sent" cards are built; only the diff is owed (the foundation pass's list).
- E2b the Maestro write path on live (planned and approved 2026-11-18; E2a, the browse half, is built): `.maestro/write/`, run only by `npm run automation -- --write` with its own guard; W1 customer intake → diagnosis → Elie → booking (address tagged "Maestro run <tag>"), W2 Elie quotes $25, W3 the customer accepts, W4 Elie starts, completes and marks paid, W5 the customer reviews 5 stars, "Good job."; as the demo customer and Elie. Revised 2026-11-20 (Mahmoud): the tag is unique per run (`Maestro run <YYYYMMDD-HHMMSS>`); write flows carry a `writes` tag that `config.yaml` excludes; one parent flow runs W1–W5 and each part finds the job by its tag, checks its state first (already done: skip; expected: write; else fail), never retries a write, and treats a 409 as look again; a cleanup subflow cancels, as the customer, every tagged job not completed or cancelled, at the start of each write run and alone with `-- --clean`; a run that fails after "complete" leaves a completed, unreviewed tagged job, accepted. Two steps: E2b-1 (W1 and cleanup) and E2b-2 (W2–W5), both built 2026-11-20; the phone runs are owed.
- `ui/ChipRow`'s set name (`accessibilityLabel` on a plain `View`) never reaches Maestro's hierarchy (E1, 2026-11-18); check with TalkBack (the L1 check) whether it is read out, and if not, a ChipRow fix as its own step.

Items rejected for good are in CLAUDE.md "Explicitly out of scope" and are not repeated here.
