# Progress

Where the project stands. Rules: CLAUDE.md "Progress tracking". If this file disagrees with
`git log`, git wins.

**Deadline:** demo on 2026-11-13. Until then, in order: C1-7a, C1-7b, then C2 minimal (inbox,
job brief + reject, quote, start/complete). If time remains: C1-9, mark paid. 12 Nov is
reserved for D: release APK, icon, server smoke, pending phone checks. Everything else is
under **Later**.

## Phases

| Phase | Done when | Status |
|---|---|---|
| S  | Server API complete | done — `fixify-server` `dev` at `04b8b07` (trust loopback proxy); deployed on an Oracle VM behind Caddy, `https://fixify-api.duckdns.org` (`Fixify-deploy.md`) |
| C0 | Auth + app shell | done — last step C0-4 `09686af` |
| C1 | A customer can describe a problem, get a diagnosis, book, track, and review, with the provider driven by API calls on `fixify_verify` | done — C1-1 … C1-7 and C1-9 committed; C1-8 cut to Later |
| C2 | A provider can do their side in the app: working hours, quote, start/complete, mark paid, ratings | minimal set done (C2-1 … C2-4): inbox, job brief + reject, quote, start/complete, mark paid |
| C3 | Job timeline + notification centre | done — timeline T1a–T1c, notifications N1; refetch on focus and pull only; T1c checked on the phone (2026-11-08) |
| D  | Before the demo: `npm run smoke` passes on the server, live `fixify` clean | in progress — production server up on HTTPS; D1 app icon done and the release APK build checked (final build 12 Nov); smoke passed on `fixify_verify` (2026-11-07, 65 steps); cleaning live `fixify` dropped |

## C1 steps

| Step | Status | Commit |
|---|---|---|
| C1-1a districts data layer, sign-out hook, categories sequence guard | done | `b491e85` |
| C1-1b customer tabs, Home trades grid, district picker, Account | done | `98fe01e` |
| C1-2a price/dateTime/enums, providers API, ProviderSearchStore | done | `76a2f7b` |
| C1-2b provider list screen, ProviderCard | done | `2bc4657` |
| C1-3a provider profile and slots API, ProviderProfileStore | done | `643eb04` |
| C1-3b provider profile screen, slots, call button | done | `830e80e` |
| C1-4a requests API, booking enums, BookingFormStore | done | `e5cb59e` |
| C1-4b booking screen | done | `6a34184` |
| C1-5a photos wrapper, intake API, IntakeStore | done | `8ccce07` |
| C1-5b intake chat screen, Describe a problem on Home | done | `1206c8a` |
| C1-6a analysis polling + diagnosis card | done — verified over the API on `fixify_verify`; checked on the phone (2026-11-07) | `3b2bba5` |
| C1-6b trade choice, Find providers, booking with `intakeSessionId` | done; checked on the phone (2026-11-07) | `cc8ad35` |
| C1-7a requests API (list, details, accept, decline, cancel), `JobsStore`, `JobStore` | done — jest, and the live list/details shapes on `fixify_verify`; no UI yet | `110079e` |
| C1-7b-1 Jobs tab and list, `ui/StatusBand`, `lib/jobStatus` | done; checked on the phone (2026-11-07) | `ba518bc` |
| C1-7b-2 job screen: quote card, visits, cancel, call | done; checked on the phone (2026-11-07) | `e741677` |
| C1-9a review API (`createReview`), `ReviewFormStore`, `JobStore.canReview` | done — jest, and a review on a completed job over the API on `fixify_verify` | `e6e9756` |
| C1-9b `ui/StarInput`, the `/review/<id>` form ("Final payment.png", Leave a Review, one rating), "Leave a review" and "You reviewed this job" on the job | done; checked on the phone (2026-11-07) | `f5c4dbc` |

Outside the numbered steps: K1, the keyboard offset for form screens under a header, `1474ce8`;
production API URL, `EXPO_PUBLIC_USE_RN_FETCH` and the phone scripts, with the HTTPS deploy
runbook in `Fixify-deploy.md`, `6d42cef`.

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

## UI pass (approved 2026-11-05, outside the numbered steps)

The customer screens restyled to the Figma frames, one commit each.

| Step | Status | Commit |
|---|---|---|
| U1a Home: header band, banner, 3-column trades grid with icons (node 32:5579) | done | `0759281` |
| U1b pill tab bar: round icon buttons, no labels, no blur (node 32:5579) | done | `16c21cb` |
| U2a provider list: initials avatar, flat cards on the gray page (node 24:3300) | done | `ca08f54` |
| U2b profile: header card, rating summary, review cards, fixed Book bar (node 24:6002) | done | `6ec257f` |
| U3 booking summary and order confirmation ("Sample Booking Process.png", node 26:9583) | cut to Later | — |
| U4 provider inbox polish: profile card with counts, To do / Booked / Past sections, `EmptyState` icon (borrowed customer frames, via the `fixify-ui` skill) | done; checked on the phone (2026-11-07) | `1551822` |
| L1 Inter everywhere: `@expo-google-fonts/inter`, `fontFamilies` token, `FontStore` holds the splash | done; checked on the phone (2026-11-07) | `9abb42c` |
| L2 depth and color: `primary.tint` / `secondary.tint` tokens, soft shadows on cards, tinted status bands, `IconBadge` with the trade icon on job cards | done; checked on the phone (2026-11-07) | `633661c` |
| L3 motion and brand header: `lib/motion` (press springs on `Card` and `Button`, cards fade up on first appearance), `HeaderBand` with counts on My jobs and the provider home | done; checked on the phone (2026-11-07) | `6d1912f` |
| U5 job screen, from the critique (`.impeccable/critique/`): a quote waiting on the customer leads, under the status, and names the time it books; WCAG AA text (PRODUCT.md): `secondary.ink` for the active status band, `DetailRow` labels and outline buttons on `textMuted.default` | done; checked on the phone (2026-11-07) | `94a93ad` |
| U7 Home search field text and icon on `textMuted.default` (6.64:1, was `textMuted.disabled` at 1.59:1), the Blocker from the 2026-11-07 critique (`.impeccable/critique/`) | done; checked on the phone (2026-11-07) | `8549438` |
| U8 AA batch from the same critique: secondary text on `textMuted.default` (was `textMuted.subtle`, 4.23:1) on job cards, provider cards, ratings, booking, review dates, input helper text and chat times; the `ProfileHeader` subtitle on `secondary.ink` (was `secondary.dark`, 4.17:1) | done; checked on the phone (2026-11-07) | `21639da` |
| U6 slot taken on accept: "Pick another time" → the provider's slots → `POST /requests/:id/requested-start` → accept again (T4), keeping the request; replaces the "Cancel this request" message, since cancel and rebook fails for a session booking (`SESSION_ALREADY_BOOKED`). The profile opens in a "pick a new time" mode at the job's length, with "Use this time" (started in `fixify-cd`, finished here) | done — jest, and the endpoint over the API on `fixify_verify`; checked on the phone (2026-11-07) | `83318c3` |
| U9 the rest of the 2026-11-07 critique's Shoulds (`.impeccable/critique/`): `minHeight` on the banner and the Home field; wrapping auth link rows; a scrolling onboarding slide; bookable times as wrapped chips; "AI suggestion" on the customer's diagnosis; fuller TalkBack labels on provider and job cards, `DetailRow` read as one item, "Step n of 3"; Account on the `HeaderBand`; a back arrow on the auth forms; outline buttons edged in `textMuted.faint` (3.39:1); "provider" for "Tasker" in all copy; `progressHeight` token | done; checked on the phone (2026-11-07) | `18357fe` |
| U10b peak moments and the critique's P2s (2026-11-07 demo-path critique, `impeccable` with the `mobile-app-ui-design` lens): `JobStore.headline` in a card under the job's status ("Booked for …", "Job done. How did … do?", the thank-you once reviewed) with "Leave a review" in it; the booking confirmation with the time, address and "See your job"; the diagnosis card fades in per state, with confidence as a band; status bands and the diagnosis read out by TalkBack; the Home field's sparkle icon and "Describe the problem or add a photo"; stars on `secondary.dark` (3:1); "Completed job" on review cards; "How long is the job?" over the duration chips; "Revise the price" as the revision form's title, no invented price placeholder; spinners while availability and job photos first load | done — jest; checked on the phone (2026-11-07) | `067cbe8` |
| U10c full-screen photo viewer: `@likashefqet/react-native-image-zoom` (CLAUDE.md "Stack"), `ui/PhotoViewer` (Modal, pinch and double-tap zoom, close or back), every `PhotoGrid` thumbnail opens it (job photos on both sides, chat photos, the provider's view of the customer's photos) | done; checked on the phone (2026-11-07). The photo is `expo-image` inside the library's `Zoomable`: its own `ImageZoom` loads through RN's `Image`, which showed nothing for these photos | `067cbe8`, fix `8b1b915` |
| U11 job photos as a full-width grid (2026-11-07 `impeccable layout` evaluation): `PhotoGrid` `fill` (default), 3 square tiles per row (`PHOTO_COLUMNS`, a constant in the component, decided 2026-11-07) spanning the column, gap `spacing.sm`, a short last row kept on the columns; `inline` keeps the 72dp thumbnails (gap now `spacing.sm`) for chat bubbles | done; checked on the phone (2026-11-07) | `0b15a2c` |
| U12 the critique's consistency leftovers: section titles on the provider's job screen at `heading7Bold`, as the customer's (which follows its Figma frame), and its diagnosis title at `heading6`, as the customer's diagnosis card; `DetailRow` values at `bodyM` over `bodyS` labels; `lib/confidence` reuses `jobStatus`'s tones. The profile's "Customer Ratings" block stays: it and the header's rating are both in node 24:6002 | done; checked on the phone (2026-11-07) | `1cd7cb2` |
| U13 small leftovers: `JobPhotosStore.canAdd` (the screen and `send()` read one rule); a `SectionTitle` on the provider's job screen for `Section` and "From the customer". Not done, on purpose: one shared camera-denied message (`lib/photos` is mocked by a factory in both stores' tests, so the constant would need copying into both mocks) and one shared photo-source helper (each `api/` file wraps its own resource) | done — jest; checked on the phone (2026-11-08) | `786902e` |
| W1a working hours, data: `replaceOwnAvailability` (`PUT /providers/me/availability`); `AvailabilityStore.workingHours` from the same profile load, `setWorkingHours` after a save (drops a load sent before it); `lib/workingHours` (30-minute steps 06:00–22:00, Mon-first weekdays, `hoursSummary`); `WorkingHoursFormStore` (chosen days, one window for all, End only after Start and moved on when Start passes it, one window per day sent, never optimistic) | done — jest; the endpoint is exercised by `npm run smoke` (2026-11-07, passed) | `2cf1ec7` |
| W1b working hours, screens: `/hours` (day chips Mon–Sun, Start and End rows, the mixed-hours and no-days notes, Save and its error, back on success) and `/hours-time?field=start\|end` (a `SelectRow` list as the district picker, opening at the current time, End only after Start); a Working hours card on the provider home ("Mon–Fri, 9:00–17:00", or "Not set: customers can't book you"); `chevron-forward` in `ui/Icon` | done; checked on the phone (2026-11-08) | `1c03903` |
| T1a job timeline, data: `JOB_EVENT_TYPE` (18 values); `EventEntry` and `getRequestTimeline` (`GET /requests/:id/timeline`); `JobTimelineStore` (open per job, sequence guard, an unknown type kept for a generic entry, a malformed time or actor an error, sign-out reset); `JobStore` and `ProviderJobStore` reload it after each action's refetch | done — jest; the endpoint is in `npm run smoke` (step 63, passed 2026-11-07) | `7b11145` |
| T1b job timeline, wording: `lib/jobEvents` `eventLine(entry, viewerRole, otherPartyName)`: the text per event type (approved 2026-11-07; prices via `formatPrice`, times via `formatSlotStart`, a missing or malformed value left out, an unknown type "Job updated") and who acted ("You", the other party's name, or none once the account is gone); also for the notification feed | done — jest | `d43cee1` |
| T1c job timeline, UI: `ui/Timeline` (a dot per entry on a hairline, the latest in the brand color, each entry read as one item; the dot is the Ionicons `ellipse` at `iconSizes.sm`, so no new token); `screens/shared/JobTimeline` (the entries, a spinner until the first answer, or a `Notice`); a Timeline section near the end of both job screens, hidden when there are no events, loaded on focus and on pull; `timeline` computeds on `JobStore` and `ProviderJobStore` via `lib/jobEvents.timelineItems` | done; checked on the phone (2026-11-08) | `f74ddb3` |
| N1 notifications (approved 2026-11-07, one commit): `api/notifications.ts` (`GET /notifications`, `POST /notifications/read`, `POST /notifications/:id/read`, server `6bddd7d`); `isWellFormedEntry` moved to `lib/jobEvents`; `NotificationsStore` (sequence guard, a malformed item an error, opening the feed marks nothing, `markOneRead` for a tapped unread row and `markAllRead` up to the newest shown `at` unchanged, each updating rows only once the server confirms, `isMarkingAll`, `markError`, `rows` via `eventLine` as "who · time", sign-out reset); `ui/NotificationBell` (`notifications-outline`, a `status.success` `ellipse` dot while unread) as an optional `bell` on `ui/HeroHeader` and `ui/HeaderBand`; `screens/shared/NotificationsScreen` for both roles at `/notifications` (customer) and `/activity` (provider), flat cards opening the job, a ghost "Mark all as read" button while unread, disabled in flight; both homes load the feed on focus for the dot. Times absolute; no paging, no polling | done — jest; phone check passed 2026-11-07 | `716c2e9` |

Phone checks: Mahmoud tested the app on 2026-11-07, against live `fixify`, and confirmed the
steps above; its test data is cleaned in D.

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
| G1 provider cancel: `ProviderJobStore` `canCancel` (scheduled, in progress) and `cancel()`; "Cancel this job" behind a confirm on the provider's job; `ui/Button` `destructive` (outlined in `status.error`, a close icon) for provider Cancel and Decline and the customer's Cancel, which were red text links | built; checked on the phone (2026-11-08) | `d786780` |
| N2 jobs tabs (Mahmoud, 2026-11-08: provider navigation "so hard"): new `ui/SegmentTabs` (the PNG's top tabs as Material 3 secondary tabs: brand blue label and a `tabUnderline` 2 bar on a hairline); `screens/shared/JobTabs` for both roles: To do (provider) or Waiting (customer) and Booked with counts, then Past; `JobsStore` `selectedGroup` (opens on To do, kept across visits, reset on sign-out) and `selectedJobs` replace `groups`; a per-tab empty state; the count rows leave both Jobs bands (the tabs carry the counts) and `counts.completed` goes; the provider's Working hours row moves above Rates. Notifications stay on the bell | done; committed on Mahmoud's go (2026-11-08) | `e47e92d` |
| C14 cleanup, dead code (N2's follow-up): `HeaderBand` loses `stats` and `HeaderBandStat` (no screen passes them since N2); the unused `ConflictCode` and `Theme` types go; `fixify-ui` design-system.md updated for `SegmentTabs`, `JobTabs`, `tabUnderline` and the Jobs layout | done; committed on Mahmoud's go (2026-11-08) | `e69c8c0` |
| C1 `ui/RatingSummary`: the average, stars and "Based on N ratings" block, written twice (provider profile, provider Reviews), becomes one primitive, read by a screen reader as one stop ("Rated 4.5 out of 5, based on 3 ratings") | done; committed on Mahmoud's go (2026-11-08) | `c9dfad5` |
| C2 one rating formatter: `lib/stars` `formatRating` and `ratedAverage` replace the copies of `toFixed(1)` and the "has a rating" check in `Rating`, `RatingSummary`, `ProviderCard`, `ProviderProfileScreen` and `ProviderAccountScreen`; `Stars` keeps its own spoken form | done; committed on Mahmoud's go (2026-11-08) | see `git log` |
| Cleanup: unused `inverse` on `Avatar` and `Button` and `Avatar`'s `shape` prop removed (unused since U9); the fixify-ui Button row gains `destructive` | built; checked on the phone (2026-11-08) | see `git log` |
| C8 `lib/routeParams`: `uuidParam` and `positiveIntParam` replace the UUID and whole-number checks copied across the route files and `lib/sessionBooking`; behaviour unchanged | built; checked on the phone (2026-11-08) | see `git log` |
| C9 `screens/shared/pushedScreenOptions`: the header options and styles written twice in the customer and provider layouts; the auth forms keep their own; nothing visible changes | built; checked on the phone (2026-11-08) | see `git log` |
| C13 `lib/providerText`: `providerDetails` ("Metn · 8 years experience") leaves `ProviderCard`, so the provider's Account no longer imports from a customer card; `cardLabel` stays on the card (one caller); nothing visible changes | built; checked on the phone (2026-11-08) | see `git log` |
| C5 `formatTimeRange` in `lib/dateTime` replaces the four copies of "start – end" (both job screens, `SlotPicker`, `BookingScreen`); `screens/shared/VisitRows` holds the visit rows written twice on the job screens; nothing visible changes | built; checked on the phone (2026-11-08) | see `git log` |
| C6 `ui/MetaRow`: the small icon and caption line written three times on `JobCard` and `ProviderCard`; the address row on the provider's job stays its own; nothing visible changes | built; checked on the phone (2026-11-08) | see `git log` |
| Success check (Mahmoud, 2026-11-08): the green check on "Request sent" pops into place after the server's 201; `ui/IconBadge` `popIn`, `lib/motion` `SUCCESS_ENTERING`, instant with reduce motion; no new library (Lottie, Moti and Haptics considered and not taken) | built; checked on the phone (2026-11-08) | see `git log` |
| C7 `screens/shared/AccountRows`: `EmailRow`, `PhoneRow`, `EditDetailsRow` and `LogOutGroup`, written on both Accounts; one component per row so `ListGroup` keeps its dividers; nothing visible changes | built; checked on the phone (2026-11-08) | see `git log` |
| C3a `ui/LoadState`: the centred area around a loading, error or empty state, on the customer and shared screens (18 uses); each screen keeps its own branching; `BookingScreen` keeps its own (it adds a gap); nothing visible changes | built; checked on the phone (2026-11-08) | see `git log` |
| C3b `ui/LoadState` on the provider screens (10 uses); nothing visible changes | built; checked on the phone (2026-11-08) | see `git log` |
| C4a `ui/Section`: a title over its content, plain or in a flat card, on both job screens; the provider's local `Section` and `SectionTitle` go; nothing visible changes | built; checked on the phone (2026-11-08) | see `git log` |
| C4b `ui/Section` `titleVariant` (`default`, `large`, `overline`) on seven more screens (working hours, trades, quote, follow-up, provider profile, both Accounts); the review form, `DiagnosisCard` and the profile's Ratings and Reviews keep their own; nothing visible changes | built; checked on the phone (2026-11-08) | see `git log` |
| C15-1 `JobStore` computeds: `isOpen(id)` replaces the "is this the open job?" check written on three screens; `quoteBusy` and `slotTakenMessage` leave the job screen; `retimeError` is now `otherActionError`, as the job screen uses it too; nothing visible changes | built; phone check pending | see `git log` |
| C15-2 `JobsStore` `hasJobsFor(role)`: the role guard written on the customer's Jobs tab and the provider's home; nothing visible changes | built; phone check pending | see `git log` |
| C15-3 `ProviderJobStore` `isOpen(id)`: the "is this the open job?" check written six times on the provider's job, quote, follow-up and parts screens; the quote form reads `parts`; nothing visible changes | built; phone check pending | see `git log` |
| C16 `screens/shared/JobList`: the tabs, list and per-tab empty message written on the customer's Jobs tab and the provider's home; each screen keeps its band, loading and error states; nothing visible changes | built; phone check pending | see `git log` |
| C17 an overlapping time on booking or on changing a pending job's time (server `a97532b`) shows the server's message, read from a new `409 TIME_OVERLAP` code; every other 409 there keeps the client's copy. Needs the server change (code only on the requested-time guard; accept and follow-up stay `CONFLICT`), then a deploy | built; server change and phone check pending | see `git log` |
| Cleanup C3 … C13, C15 from the 2026-11-08 audit (Mahmoud, 2026-11-08: "do all the cleanup"), resumed 2026-11-08 and stopping the evening of 11 Nov (C10–C12 not before the APK), each planned and approved on its own: C3a/b `ui/LoadState`; C4a/b `ui/Section`; C5 `formatTimeRange` + `shared/VisitRows`; C6 `ui/MetaRow`; C7 `shared/AccountRows`; C10–C12 split ProviderJobScreen, ProviderProfileScreen, ProviderAccountScreen; C13 provider text formatters to `lib`; C15 store computeds (one store per commit). Audit proposals P1–P8 (visual or token changes) are decided one by one | to do | — |
| G6 provider area (`PATCH /providers/me` `area`; moved ahead of G2 by Mahmoud, 2026-11-08): an app-registered provider is never found by a district search until set. District row on Your profile, picker at `/area` (`screens/shared/DistrictList` shared with the customer's picker), a "Set your district" prompt on the provider home while unset | built; checked on the phone (2026-11-08) | see `git log` |
| G2 AI: full diagnosis (suggested parts, urgent on the customer's card; Urgent preset at booking; urgent in the provider's brief). The preset applies once per session and only when the customer kept the diagnosed trade | built; checked on the phone (2026-11-08) | see `git log` |
| G3a follow-up visit, logic: `addFollowUpVisit`, `FollowUpFormStore` (times from `GET /providers/:id/slots`, so within working hours and 7 days; a provider who paused new jobs gets a paused state), `ProviderJobStore` `canAddFollowUp`, and `canStart` / `canComplete` now read the visits (between visits the job is in progress with none running) | built; nothing on the phone until G3b | see `git log` |
| G3b follow-up visit, screen: the form at `/follow-up/[id]`, its link on the job, "Start next visit", the customer's next-visit headline; `screens/shared/SlotPicker` shared with the provider profile | built; checked on the phone (2026-11-08) | see `git log` |
| G4a parts list, logic: `saveRequestItems`, `partPriceProblem`, `PartsFormStore` (name, quantity, price; a kept part's unit is sent back unchanged), `ProviderJobStore` `canEditParts` and `parts` | built; nothing on the phone until G4b | see `git log` |
| G4b parts list, screen: the form at `/parts/[id]`, a Parts section on the job, `screens/shared/PartRows` shared with the quote form (its "Suggested parts" title is now "Parts") | built; checked on the phone (2026-11-08) | see `git log` |
| G5a trades and callout rates, logic: `replaceOwnCategories`, `CategoriesFormStore` (ticked trades and their rates, sent whole), `ratePriceProblem` (blank or more than zero), `AvailabilityStore` `setCategories` | built; nothing on the phone until G5b | see `git log` |
| G5b trades and callout rates, screen: the form at `/trades` (chips for trades, a rate card per ticked trade); Edit trades and rates on Your profile; `CategoriesFormStore` `selectedCategories` | built; checked on the phone (2026-11-08) | see `git log` |
| U9 provider profile card (Mahmoud, 2026-11-08; reverses D-P2 "P2 · Pro badge"): the dark "Fixify profile" card becomes the white `ProfileHeader` customers see, with rating and reviews once rated; the status stamp and trade tags go (the switch and Rates show them); `ui/BrandCard` and `ui/Tag` deleted | built; checked on the phone (2026-11-08) | see `git log` |
| G8 customer sees the parts with the quote (`GET /requests/:id` `items`, server `b071fb3`): name and quantity only in `QuoteCard`; `JobStore` `parts` | built; checked on the phone (2026-11-08) | see `git log` |
| G7a edit name and phone, logic, both roles: `updateCurrentUser` (`PATCH /users/me`), `ProfileFormStore` (sends only what changed), `fullNameProblem` and `phoneProblem` shared with signup, `AuthStore` `setUser` | built; nothing on the phone until G7b | see `git log` |
| G7b edit name and phone, screen: `screens/shared/EditDetailsScreen` at `/edit-details` (customer) and `/edit-profile` (provider); Edit name and phone on both Accounts; the provider's card reads the signed-in user's name | built; checked on the phone (2026-11-08) | see `git log` |

## Where the last session stopped (2026-11-07)

**Handoff (2026-11-07):** T1c is committed (`f74ddb3`); its simplify pass never finished.
N1 notifications is committed with per-notification read (server `6bddd7d`); its phone check
passed, so C3 is done. `POST /notifications/:id/read` was not curled. Phone checks pending:
W1b (working hours), T1c (timeline), U13 (Add buttons). Next: 11 Nov the Account and
provider-home UI-only batch.

**Next (plan from the 2026-11-07 gap inventory, approved):** 8 Nov working hours (W1a api
and store, W1b screen); 9 Nov job timeline; 10 Nov notifications; 11 Nov the Account and
provider-home UI-only batch; provider cancel if ahead; 12 Nov the final release APK. D so far: `npm run smoke`
on `fixify_verify` passed all 65 steps (2026-11-07, AI off). Cleaning live `fixify` is dropped
(Mahmoud, 2026-11-07). D1 is done: the app icon and
the "Fixify" launcher name, and a release APK built and not installed (`Fixify-deploy.md`,
"Release APK"). The dev client on the phone keeps the old icon until it is rebuilt.

**Open items, not yet investigated:**

- **No ratings show anywhere.** Unconfirmed reading: production has no reviews. A review needs
  a completed request, and until C2-4 and C1-9 nothing in the app could complete or review a
  job, so the rating stat, the Customer Ratings section and the review cards stay hidden or
  show "No reviews yet". To check, on the VM: `SELECT COUNT(*) FROM reviews;` in `fixify`. If
  it isn't 0, it's a client bug.
- **Estimates to correct when Figma is back:** `avatarSizes.md` (40) for the list card, read
  from the PNG.
- **Drift kept on purpose:** the profile header's green line shows "district · experience",
  not the searched trade (a trade name needs a small `ProviderProfileStore` accessor); review
  cards use radius 16, not 8; the Home banner photo stays inside its card.
- **Before the demo (D):** `npm run smoke` on the server, then clean live `fixify` of test data
  last. Dev builds run against the local server on `fixify_verify`; only the release APK uses
  the live data.
- `npm run format:check` failed on `src/lib/apiClient.ts`: the commits are LF, but this checkout
  has `core.autocrlf=true`, so a checkout can write CRLF, which prettier rejects. Fixed with
  `npm run format`; it can come back on a later checkout.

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

## Later

- C1-8 — Reschedule + Add to calendar (needs `expo-calendar`: ask before installing).
- C15's remainder (cut 2026-11-08): before the demo C15 is `JobStore`, `JobsStore` and `ProviderJobStore`'s repeated checks; the rest of the sweep (105 items across 19 stores, many of them one-comparison checks) waits.
- U3 — booking summary and order confirmation.
- Job screen, from the U5 critique: sections grouped in cards, with "Paid in cash" in the price
  card; a next-step line under the status; visit dates in the value column; the pull spinner
  showing on every focus refetch; `Notice` (an alert) used for "Here's the latest"; the trade
  as the header title; Call on cancelled and declined jobs; the customer's photos and diagnosis
  on their own job.
- `Link` `muted` (`textMuted.subtle`) is under 4.5:1 on white and the gray page.
- From the 2026-11-07 demo-path critique (P3): a next-step line on the provider's job.
- From the W1b simplify pass: a `ui/` navigation row (a pressable card with a chevron), now
  built twice (the home's Working hours card, the hours form's Start and End rows); store
  accessors by field for the hours time list, so the screen stops branching on Start/End.
- From the T1a simplify pass: one per-job list loader for `JobTimelineStore` and
  `JobPhotosStore`, whose open/load/clear are nearly the same (~35 lines).
- A Call button for the provider: the server sends only `providerPhone`, so it needs a
  `customerPhone` (server change).
- Onboarding step-3 image without chat bubbles.
- The Jobs tab's blue band follows whatever Home's redesign decides about the band (Account
  dropped it in D-C1).
- A UI pass over every screen, beyond the 2026-11-07 critique's fixes (asked 2026-11-07).
- The booking address picked as a pin on a map (like Google Maps) instead of typed (asked
  2026-11-07). It reverses CLAUDE.md's out-of-scope line ("maps … a booking address is free
  text"), so that line changes when this is taken on. It needs a server change (coordinates on
  a request; the server repo is read-only from here), a maps library (ask before installing)
  and a Google Maps API key.

Items rejected for good are in CLAUDE.md "Explicitly out of scope" and are not repeated here.
