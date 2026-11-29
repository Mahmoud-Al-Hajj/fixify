# Fixify frontend: presentation context

Snapshot of the React Native / Expo client on branch `development` at commit `9efcbef` (2026-11-23).
Read-only survey: every claim cites the file it was read from. Where a claim comes from
`PROGRESS.md` rather than the code, it says so.

**Status labels**

- **[DONE]**: the code is in the repo and committed. A note says when `PROGRESS.md` still
  records a phone check as owed.
- **[PARTIAL]**: some of it is built and a named part is missing.
- **[PLANNED]**: listed in `PROGRESS.md` or the docs and not built.
- **[UNKNOWN]**: could not be confirmed from the code.

---

## 1. Stack and versions

All from `package.json` unless noted.

| Area | Package | Version |
|---|---|---|
| Expo SDK | `expo` | ~57.0.20 |
| React Native | `react-native` | 0.86.3 |
| React | `react` | 19.2.3 |
| TypeScript | `typescript` (dev) | ~6.0.3 |
| State | `mobx` / `mobx-react-lite` | ^7.0.3 / ^5.0.3 |
| Routing | `expo-router` | ~57.0.19, typed routes on (`app.json` `experiments.typedRoutes`) |
| React Compiler | | on (`app.json` `experiments.reactCompiler`) |
| Maps | `@maplibre/maplibre-react-native` | 11.5.1 (exact), OpenFreeMap `liberty` style (`src/lib/geo.ts` `MAP_STYLE_URL = https://tiles.openfreemap.org/styles/liberty`) |
| Location | `expo-location` | ~57.0.23, foreground only (`app.json` plugin config) |
| Animation | `react-native-reanimated` / `react-native-worklets` | 4.5.1 / 0.10.1 |
| Gestures | `react-native-gesture-handler` | ~2.32.0 |
| Haptics | `expo-haptics` | ~57.0.3 |
| Photos | `expo-image-picker`, `expo-image-manipulator`, `expo-image` | ~57.0.20, ~57.0.21, ~57.0.4 |
| Photo zoom | `@likashefqet/react-native-image-zoom` | 4.3.0 |
| Calendar | `expo-calendar` | ~57.0.6 (legacy `createEventInCalendarAsync` only, `src/lib/calendar.ts`) |
| Sharing | `react-native-view-shot`, `expo-sharing` | 5.1.0, ~57.0.26 |
| Secure token storage | `expo-secure-store` | ~57.0.3 |
| Other storage | `@react-native-async-storage/async-storage` | 2.2.0 |
| Fonts | `@expo-google-fonts/inter` | ^0.4.2 |
| Icons | `@expo/vector-icons` | ^15.0.2 (Ionicons names such as `home-outline` in `src/app/(customer)/(tabs)/_layout.tsx`) |
| Native builds | `expo-dev-client` | ~57.0.21; built on EAS (`eas.json`, `docs/decisions.md` "Native builds on EAS") |
| Tests / lint | `jest` ~29.7.0 with `jest-expo`, `eslint` ^9 with `eslint-config-expo`, `prettier` ^3.9.10 | |
| E2E | Maestro flows in `.maestro/` run by `npm run automation` (`package.json` scripts) | |

- Android only, light theme only: `app.json` `userInterfaceStyle: "light"`, package `com.mahjooj.fixify`.
- HTTP is plain `fetch` in `src/lib/apiClient.ts`; no axios (`docs/decisions.md` "Not used").
- Rejected or removed libraries, with reasons, are in `docs/decisions.md` "Libraries": React Native Paper (not adopted), `@gorhom/bottom-sheet` (not adopted), `react-native-keyboard-controller` and `lottie-react-native` (installed, then removed on 2026-11-11 when the local native rebuild failed).

## 2. Architecture

### Folder structure (2 levels)

```
src/
├── app/                 Expo Router routes (thin files that render a screen)
│   ├── (onboarding)/    welcome, step-1..3
│   ├── (customer)/      (tabs)/, providers/, jobs/, review/, new-time/, book, intake, …
│   ├── (provider)/      (tabs)/, requests/, quote/, parts/, follow-up/, move-visit/, hours…
│   └── login, login-email, signup, signup-trades, session-error, _layout
├── screens/             screen components
│   ├── auth/  customer/  onboarding/  provider/  shared/
├── components/ui/       58 presentational primitives (+ ripple.ts)
├── stores/              30 MobX stores (each with a .test.ts)
├── api/                 8 files, one per server resource
├── lib/                 plain logic: apiClient, dateTime, price, enums, motion, …
├── helpers/             PullState (a MobX piece several stores hold)
├── theme/               theme.ts tokens, types.ts, contrast and theme tests
└── types/               formData.d.ts
```

### Navigation (`src/app/_layout.tsx`)

The root is one `Stack` whose groups are gated by `Stack.Protected` guards. A guard flipping
moves the user; screens never navigate after login or logout (comment in `src/app/_layout.tsx`).

| Guard | Group |
|---|---|
| `authStore.restoreError !== null` | `session-error` |
| `!onboardingStore.hasCompletedOnboarding` | `(onboarding)` |
| onboarding done and signed out | `login`, `login-email`, `signup`, `signup-trades` |
| `authStore.isCustomer` | `(customer)` |
| `authStore.isProvider` | `(provider)` |

- The splash stays up until fonts, onboarding state and the stored session have settled (`when(...)` in `src/app/_layout.tsx`).
- Each role has its own `(tabs)` plus a `Stack` of pushed screens with a native header (`src/app/(customer)/_layout.tsx`, `src/app/(provider)/_layout.tsx`).
- Customer tabs: Home, Jobs, Account (`src/app/(customer)/(tabs)/_layout.tsx`). Provider tabs: Jobs (`dashboard`), Reviews, Account (`profile`) (`src/app/(provider)/(tabs)/_layout.tsx`). Both draw through `screens/shared/RoleTabBar`. The Jobs tab shows a "your turn" count (`showsYourTurn: true`).
- Role paths are distinct (customer `/jobs/[id]`, provider `/requests/[id]`), so no provider path matches a customer one (comment in `src/app/(provider)/(tabs)/_layout.tsx`).

### MobX stores (`src/stores/`)

| Store | Owns |
|---|---|
| `AuthStore` | the signed-in user, login, register, logout, session restore, 401 handling, sign-out callbacks |
| `OnboardingStore` | whether onboarding is done and the role picked at signup |
| `FontStore` | whether Inter has loaded; nothing renders until it settles |
| `LoginFormStore`, `SignupFormStore` | the auth forms' fields and validation |
| `CategoriesStore` | the trade list (`GET /categories`) and its load state |
| `DistrictStore` | the fixed district list and the customer's chosen district (kept on the device per account, so it survives logging out) |
| `TradeSearchStore` | Home's trade search query and matches |
| `IntakeStore` | the AI intake conversation: draft, photos, sending, the analysis poll, the diagnosis |
| `DiagnosisShareStore` | the "Share diagnosis" sheet |
| `ProviderSearchStore` | the provider list for a trade and district, and its sort |
| `ProviderProfileStore` | a provider's public profile, job length, the day and slot chosen |
| `BookingFormStore` | the booking form: description, address, directions, map pin, urgency, submit |
| `MapPickerStore` | the map picker's open state, centre point, "Use my location" |
| `JobsStore` | both roles' job lists, grouped into tabs, and the "next visit" card |
| `JobStore` | the customer's open job: quote accept/decline, cancel, new-time answers, calendar |
| `ProviderJobStore` | the provider's open job and brief: decline, quote state, start, complete, mark paid, cancel, directions, calendar, next-step line |
| `JobTimelineStore` | one job's event history |
| `JobPhotosStore` | one job's before/after/extra photos and the upload batch |
| `NotificationsStore` | the notification feed, grouped by day, read marks |
| `QuoteFormStore` | a first or revised quote |
| `PartsFormStore` | the provider's editable parts list |
| `FollowUpFormStore` | booking a follow-up visit |
| `RescheduleFormStore` | proposing a new time for a visit (both roles) |
| `ReviewFormStore` | the customer's stars and comment |
| `AvailabilityStore` | the provider's "taking new jobs" switch, working hours, own profile |
| `WorkingHoursFormStore` | the weekly hours form |
| `CategoriesFormStore` | the provider's trades and callout rates |
| `MyReviewsStore` | the provider's own rating and recent reviews |
| `ProfileFormStore` | name and phone, both roles |

Each store's role is from its header comment in the file. `src/helpers/PullState.ts` holds the pull-to-refresh state several stores use.

### API layer

- `src/lib/apiClient.ts` is the only module that calls `fetch`. Base URL from `EXPO_PUBLIC_API_URL` (throws at startup if missing; trailing slashes stripped). 15 s timeout through `AbortController`. JSON or `FormData` bodies.
- Auth: `Authorization: Bearer <token>` on every call unless `authenticated: false`. Token in `expo-secure-store` under `auth.token`, with an in-memory copy so image sources can be built during render (`src/lib/secureStorage.ts`).
- Errors: the server's `{ error: { code, message } }` becomes an `ApiError(status, code, message)`. Network failure becomes `NETWORK_ERROR`, unparseable bodies `INVALID_RESPONSE`. Every 401 on an authenticated call runs the handler registered by the auth store, which signs out. `toUserMessage` is the one place an error becomes user-facing text, and hides `VALIDATION_FAILED` details (`src/lib/apiClient.ts`).
- `src/api/` has one file per resource: `auth`, `categories`, `districts`, `intake`, `notifications`, `providers`, `requests`, `users`.
- The production server is at `https://fixify-api.duckdns.org` on an Oracle VM behind Caddy (`PROGRESS.md` "Phases", row S).

## 3. Screen inventory

39 route files (excluding 6 `_layout.tsx`), rendering screens from `src/screens/`. The mapping is from each route file's import. "Status" is from the code and `PROGRESS.md`.

### Onboarding and auth

| Route | Role | Purpose | Main components | Status |
|---|---|---|---|---|
| `/welcome` | both | pick "I need a provider" or "I'm a provider" | `onboarding/WelcomeScreen` | [DONE] |
| `/step-1`..`/step-3` | both | three intro slides with progress bars | `onboarding/OnboardingSlideScreen`, `ui/ProgressSteps`, `Onboarding_image_1..3.png` | [DONE] |
| `/login` | both | entry: "Continue with email", "Log in" link | `auth/LoginScreen` | [DONE] |
| `/login-email` | both | email and password login | `auth/LoginFormScreen` | [DONE] |
| `/signup` | both | registration | `auth/SignupScreen` | [DONE] |
| `/signup-trades` | provider | pick trades at signup | `auth/ProviderTradesScreen` | [DONE] |
| `/session-error` | both | the stored session couldn't be checked | `auth/SessionErrorScreen` | [DONE] |

### Customer

| Route | Purpose | Main components | Status |
|---|---|---|---|
| `/` (tab Home) | hero with trade search field, trade tiles, "up next" card, AI banner, notification bell | `CustomerHomeScreen`: `HeroHeader`, `Banner`, `UpNextCard`, `Skeleton` | [DONE] |
| `/search` | find a trade by everyday words | `TradeSearchScreen`, `ui/SearchField` | [DONE], phone check owed (`PROGRESS.md` H2b) |
| `/intake` | describe the problem with text and photos; AI diagnosis | `IntakeChatScreen`, `IntakeGuide`, `DiagnosisCard`, `ui/ChatBubble`, `ui/ChatComposer` | [DONE] |
| `/providers` | providers for one trade, sort chips | `ProviderListScreen`, `ProviderCard`, `ChipRow` | [DONE] |
| `/providers/[id]` | provider profile, rates, available times by day, reviews, Call | `ProviderProfileScreen`, `ProfileHeader`, `ProfileSlotsSection`, `RatingSummary`, `ReviewCard`, `CallButton` | [DONE] |
| `/book` | "Send a request": description, address, map pin, directions, Urgent | `BookingScreen`, `BookingPinPreview`, `BookingSummaryCard` | [DONE] |
| `/book-pin` | pin the location on a map | `MapPickerScreen`, `ui/MapView`, `MapPin` | [DONE] |
| `/district` | choose the search district | `DistrictPickerScreen` | [DONE] |
| `/jobs` (tab Jobs) | job lists by tab | `JobsScreen`, `shared/JobList`, `JobCard` | [DONE] |
| `/jobs/[id]` | job: status, stepper, next step, quote, visits, calendar, diagnosis, photos, timeline, Call, Cancel | `JobScreen` (see §4.9) | [DONE] |
| `/new-time/[id]` | propose a new visit time | `shared/RescheduleScreen` | [DONE] |
| `/review/[id]` | stars and comment | `ReviewFormScreen`, `StarInput`, `SuccessMark` | [DONE] |
| `/notifications` | notification feed | `shared/NotificationsScreen` | [DONE] |
| `/account` (tab Account) | "Personal hub": name, avatar, details, district, log out | `AccountScreen`, `ListGroup`, `ListRow` | [DONE] |
| `/edit-details` | edit name and phone | `shared/EditDetailsScreen` | [DONE] |

### Provider

| Route | Purpose | Main components | Status |
|---|---|---|---|
| `/dashboard` (tab Jobs) | setup prompts, paused notice, today's visit, job tabs | `ProviderHomeScreen`, `HeaderBand`, `UpNextCard`, `JobList` | [DONE] |
| `/requests/[id]` | the job brief and all job actions | `ProviderJobScreen` (see §5) | [DONE] |
| `/quote/[id]` | send a first or revised quote | `QuoteFormScreen`, `PartRows` | [DONE] |
| `/parts/[id]` | edit the parts list | `PartsFormScreen` | [DONE] |
| `/follow-up/[id]` | book a follow-up visit | `FollowUpFormScreen`, `SlotPicker` | [DONE] |
| `/move-visit/[id]` | propose a new visit time | `shared/RescheduleScreen` | [DONE] |
| `/reviews` (tab Reviews) | own average and reviews | `ReviewsScreen`, `ReviewCard` | [DONE] |
| `/profile` (tab Account) | brand card, "Taking new jobs" switch, rates, hours, details, log out | `ProviderAccountScreen` | [DONE] |
| `/hours`, `/hours-day`, `/hours-time` | weekly working hours, per day or the same every day | `WorkingHoursScreen`, `WorkingHoursDayScreen`, `WorkingHoursTimeScreen` | [DONE] |
| `/trades` | trades and callout rates | `CategoriesFormScreen` | [DONE] |
| `/area` | the provider's one district | `ProviderAreaScreen` | [DONE] |
| `/edit-profile` | edit name and phone | `shared/EditDetailsScreen` | [DONE] |
| `/activity` | notification feed | `shared/NotificationsScreen` | [DONE] |

Counts: 7 onboarding/auth routes plus 3 slide routes, 15 customer, 14 provider (some routes share a screen: `RescheduleScreen`, `NotificationsScreen`, `EditDetailsScreen`, `OnboardingSlideScreen`).

## 4. Customer flow, step by step

1. **Onboarding and signup** [DONE]: Welcome asks "I need a provider" / "I'm a provider" (`src/screens/onboarding/WelcomeScreen.tsx`), three slides, then Login with "Continue with email" or "Log in" (`src/screens/auth/LoginScreen.tsx`). The role chosen is signup intent only; `user.isProvider` picks the group (`src/app/_layout.tsx`).
2. **Home** [DONE]: a search field ("Search trades", opens `/search`), trade tiles, an "up next" card when a visit is coming, and a banner "Not sure who to call?" with "Ask Fixify AI" that opens the intake (`src/screens/customer/CustomerHomeScreen.tsx`; copy from `PROGRESS.md` H1/H3).
3. **Describe the problem** [DONE]: a chat screen. Empty, it shows a guide with photo tips and four starter lines (`src/screens/customer/IntakeGuide.tsx`). Up to 2000 characters per message, 5 photos per message, 20 per session (`src/stores/IntakeStore.ts` constants). Photos are compressed on the phone before upload (`docs/server-contract.md` "Photos", `src/lib/photos.ts`). A "New problem" icon starts over after a confirm (`IntakeChatScreen.tsx` `confirmStartOver`). An unbooked conversation survives the app closing (`PROGRESS.md` IN2, `src/lib/storage.ts`).
4. **AI analysis** [DONE]: runs on the server. The client polls every 2 s while the chat is focused and gives up 60 s after the analysis started (`IntakeStore.ts` `POLL_INTERVAL_MS`, `ANALYSIS_DEADLINE_MS`). The wait is a "Fixify AI" chat bubble with a small spinner and a line built from real counts ("Reading your 2 messages and 3 photos. This usually takes 10–20 seconds."); after 25 s it adds "Taking a little longer than usual." (`IntakeStore.ts` `SLOW_ANALYSIS_MS`, `src/lib/intakeText.ts`; copy from `PROGRESS.md` AI3). The conversation's first load shows skeleton bubbles (`IntakeChatScreen.tsx` `ConversationSkeleton`). A haptic fires when the diagnosis arrives (`src/lib/haptics.ts` comment).
5. **Diagnosis result** [DONE]: `DiagnosisCard` / `screens/shared/DiagnosisSection`: title with the trade's icon, a confidence line in words (`src/lib/confidence.ts`), the safety note first, "What it noticed" observations (each revealed one after another on a fresh result, `src/lib/motion.ts` `revealEntering`), a facts strip (trade, kind of job, time on site; `screens/shared/DiagnosisFacts.tsx`), suggested parts (left out on a low read). Links: "Change trade", "Share diagnosis"; buttons "Find providers", and on medium/low reads "Add a close-up" / "Add more detail" (`DiagnosisCard.tsx` labels).
   - **Photo boxes** [DONE]: an observation tied to a photo shows "See in photo" and opens the photo full screen with the AI's box drawn on it (`ui/ObservationRow.tsx`, `ui/PhotoViewer.tsx`, `src/lib/diagnosis.ts` `observationViews`; checked on the phone per `PROGRESS.md` PB2).
6. **Recommended providers** [PARTIAL]: "Find providers" opens the provider list filtered to the diagnosed trade, carrying the intake session to the booking (`IntakeChatScreen.tsx` `findProviders`). There is no separate ranked "recommended" set: it is the trade's list, sorted by rating, price or availability (`src/lib/enums.ts` `PROVIDER_SORT`, default `RATING` in `ProviderSearchStore.ts`). Search is by district (`/district`).
7. **Provider profile** [DONE]: header, stats, rates, "Available times" as day chips then that day's times (`ProfileSlotsSection.tsx`, `SlotPicker`), ratings and reviews, a Call button (`ProviderProfileScreen.tsx`).
8. **Pick a slot → booking form** [DONE]: "Request this time" (`ProfileBookFooter.tsx`) opens `/book` ("Send a request"): a summary (day, time, length), description (unless booked from an intake), **Address required** (1–300 chars), optional **map pin** (`BookingPinPreview` → `/book-pin`), optional "Directions for the provider", an Urgent switch, "Send request" (`BookingScreen.tsx`, `BookingFormStore.ts` validation). The map picker has a centre pin that lifts while dragging and "Use my location" (`MapPickerScreen.tsx`, `src/lib/motion.ts` `PIN_LIFT_SPRING`). Pin bounds are limited to Lebanon (`src/lib/geo.ts` `isInLebanonBounds`).
9. **Confirm** [DONE]: after the server's 201, a "Request sent" card with day, time, address, "See your job" and "Done" (`BookingScreen.tsx`); a haptic fires after the 201 (`PROGRESS.md` RV1).
10. **Add to calendar** [DONE]: under the next visit while it is scheduled, on both job screens. Opens the phone's calendar app pre-filled with the Beirut-time visit, address, description and a reminder 60 min before; no calendar permission (`src/lib/calendar.ts`, `JobScreen.tsx` `onAddToCalendar`).
11. **Job tracking** [DONE]: `JobScreen.tsx` renders `StatusBand`, `StatusSteps` (Requested, Booked, In progress, Done), `NextStepCard`, a who/when card ending in `CallButton`, `QuoteCard`, `VisitRows`, `VisitProposal`, `WhereSection`, `DiagnosisSection`, `JobPhotoGroups` (before/after slider `ui/PhotoCompare`), `JobTimeline`, `JobRecordCard` once completed and paid, and a destructive "Cancel" link. Time edge cases: "Running late" 15 min past a booked start (`src/lib/jobStatus.ts` `isRunningLate`), "Expired" band (`PROGRESS.md` T3, SC2).
12. **Quote accept/decline** [DONE]: `QuoteCard`; accepting is server-confirmed and a 409 is handled ("Pick another time" when the requested time passed, `PROGRESS.md` SC1). A revised quote mid-job shows the provider's reason; its decline reads "Keep agreed price" (`PROGRESS.md` C2-6, UX1).
13. **Review** [DONE]: after completion the job record offers "Leave a review"; `/review/[id]` has `StarInput`, an optional comment and a `SuccessMark` on success (`ReviewFormScreen.tsx`).

## 5. Provider flow, step by step

1. **Signup with trades** [DONE]: `/signup-trades` (`auth/ProviderTradesScreen.tsx`). Afterwards: trades and callout rates at `/trades` (`CategoriesFormScreen.tsx`), district at `/area` (`ProviderAreaScreen.tsx`), name/phone at `/edit-profile`.
2. **Home setup prompts** [DONE]: when hours are missing the home asks the provider to set them; a "Closed" notice while paused (`ProviderHomeScreen.tsx` `SetupPrompts`, `PausedNotice`; `PROGRESS.md` UX4, D-P3).
3. **Weekly availability** [DONE]: "Same hours every day" or a window per weekday; one window per day (`WorkingHoursFormStore.ts`, `WorkingHoursScreen.tsx`, `WorkingHoursDayScreen.tsx`, `WorkingHoursTimeScreen.tsx`). "Taking new jobs" switch on the Account tab, never optimistic (`AvailabilityStore.ts` header).
4. **Incoming requests** [DONE]: home tabs To do · Waiting · Booked · Past, urgent first, today's visit card above the tabs (`JobsStore.ts`, `PROGRESS.md` UX6, H2).
5. **Job brief / issue card** [DONE]: `ProviderJobScreen.tsx` shows the customer's intake messages and photos as chat bubbles, the AI diagnosis (`DiagnosisSection`, observation boxes in the customer's photos), the address and map, the parts list (`PartRows`) with "Edit parts list" (`/parts/[id]`, `PartsFormScreen.tsx`), and a next-step line. Decline is a destructive link with a confirm (`PROGRESS.md` "Two design moves").
6. **Quote / revised quote** [DONE]: `/quote/[id]` with the AI's suggested parts; a revision needs a reason ("Why the price changed", "Send new price"); "Revise the price" in the Price section (`QuoteFormScreen.tsx`, `ProviderJobScreen.tsx` labels, `PROGRESS.md` C2-3, C2-6).
7. **Visits** [DONE]: footer action follows the job: Send a quote, Start job (confirm when the visit is booked for another day), "Mark as complete" (confirm), "Mark as paid (cash)" (confirm naming the amount) (`JobFooterAction.tsx`, `PROGRESS.md` UX3). "Propose a new time" (`/move-visit/[id]`) and "Add a follow-up visit" (`/follow-up/[id]`) on the visit rows (`ProviderJobScreen.tsx`). A visit under way 24 h past its start prompts to complete or add a follow-up (`src/lib/jobStatus.ts` `LONG_VISIT_HOURS`, commit `9efcbef`).
8. **Before/after photos** [DONE]: Add before / Add after, camera or library, batches of up to 5, 30 per job (`JobPhotosSection.tsx`, `JobPhotosStore.ts`); both sides see them; before/after slider (`ui/PhotoCompare.tsx`, phone check owed per `PROGRESS.md` BA1).
9. **Directions** [PARTIAL]: "Directions" opens Google Maps at the pin (`src/lib/geo.ts` `directionsUrl`, `ProviderJobScreen.tsx`). Only when the customer set a pin; without one the provider has the address text and directions text only.
10. **Completion** [DONE]: a completed sheet (`JobCompletedSheet.tsx`), then "Paid in cash" with the date, and a "Job record" card (`JobRecordCard.tsx`). Haptic on complete and paid (`src/lib/haptics.ts`).
11. **Reviews** [DONE]: `/reviews` tab, average, stars and review cards (`ReviewsScreen.tsx`).

## 6. Shared features

| Feature | Status | Evidence |
|---|---|---|
| Notification centre | [DONE] | `shared/NotificationsScreen.tsx` (feed grouped by day, "Mark all as read"), `ui/NotificationBell.tsx`; refetch on focus and pull only, no push (`docs/server-contract.md` "Contact, calendar and notifications") |
| Job timeline | [DONE] | `shared/JobTimeline.tsx`, `ui/Timeline.tsx`, `JobTimelineStore.ts`, `src/lib/jobEvents.ts` |
| Call provider (no chat) | [DONE] | `shared/CallButton.tsx` on the customer's job and provider profile; `src/lib/phone.ts` opens `tel:` |
| Provider calls customer | [PLANNED] | no `customerPhone` in `src/`; listed as a server ask in `PROGRESS.md` "UX pass" |
| Share diagnosis | [DONE] (generic, not WhatsApp-specific) | `ShareDiagnosisSheet.tsx`, `DiagnosisShareCard.tsx`, `src/lib/share.ts`: a PNG of the card through Android's share sheet, text fallback. No WhatsApp code in `src/` (grep). Phone check owed (`PROGRESS.md` SH2) |
| AI boxes on photos | [DONE] | `ui/PhotoViewer.tsx` `box`, `ui/ObservationRow.tsx`, token `photoBox.stroke` |
| Account "Personal hub" | [DONE] | `customer/AccountScreen.tsx`; `PROGRESS.md` D-C1 |
| Provider "Pro badge" account | [DONE] | `provider/ProviderAccountScreen.tsx`; `PROGRESS.md` D-P2 |
| Add to calendar | [DONE] | `src/lib/calendar.ts` |
| Map pin + still-map preview | [DONE] | `ui/MapView.tsx`, `shared/PinMap.tsx`, `customer/BookingPinPreview.tsx` |
| Reschedule (propose / accept / decline new time) | [DONE] | `shared/RescheduleScreen.tsx`, `shared/VisitProposal.tsx` |
| Trade search with local words | [DONE] | `src/lib/tradeSearch.ts` `TRADE_KEYWORDS` |
| Haptics | [DONE] | `src/lib/haptics.ts`; untested on the phone per `PROGRESS.md` HX |
| Skeleton loading | [DONE] | `ui/Skeleton.tsx`, `shared/ListSkeleton.tsx`, `shared/DetailSkeleton.tsx`, `shared/ChipsSkeleton.tsx` |
| Pull to refresh | [DONE] | `ui/RefreshControl.tsx`, `src/helpers/PullState.ts` |

## 7. Design system

All tokens are in `src/theme/theme.ts` (sourced from Figma file `Lh6ZmllxF1t4Sxi8aC1Prm`, node 23:641, per its header comment).

### Colors

| Token | Hex | Note |
|---|---|---|
| `primary.default` | `#006BAA` | brand blue; also the Android adaptive icon background (`app.json`) |
| `primary.deep` | `#00578A` | Home header band |
| `primary.ink` | `#00436A` | dark brand text, the AI's name |
| `primary.tint` | `#E8F5FC` | light blue fill (tab indicator pill) |
| `secondary.default` | `#6BAA00` | brand green |
| `secondary.dark` | `#578A00` | |
| `secondary.tint` | `#F5FCE8` | |
| `secondary.ink` | `#4A7500` | green text on tint |
| `surface.default` | `#FFFFFF` | |
| `surface.subtle` | `#EDEFF0` | ripple |
| `surface.background` | `#F5F7F9` | page background |
| `surface.inverse` | `#080808` | |
| `surface.scrim` | `rgba(0,0,0,0.32)` | behind sheets |
| `surface.overlay` | `rgba(0,0,0,0.55)` | under text on photos |
| `text.primary` / `heading` / `secondary` / `inverse` | `#000000` / `#131313` / `#2A2F32` / `#FFFFFF` | |
| `textMuted.strong` / `default` / `subtle` / `faint` / `disabled` | `#383E43` / `#545E64` / `#67737B` / `#828D94` / `#C9CED1` | |
| `border.default` | `#DBDFE1` | |
| `status.error` | `#D32F2F` | |
| `status.success` | `#4CAF50` | |
| `status.warning` / `warningInk` | `#ED6C02` / `#663C00` | safety note, Running late |

Contrast pairs are tested against WCAG 2.2 AA in `src/theme/contrast.test.ts`.

### Typography

- One family, **Inter**, a separate family per weight: 400 Regular, 500 Medium, 600 SemiBold, 700 Bold, 800 ExtraBold (`theme.fontFamilies`, loaded by `FontStore`).
- Scale (size / weight / line height): display 30/800/36, headline 24/600/30, title 19/600/24, titleSmall 17/600/22, label 15/600/20, body 15/400/22, labelSmall 13/500/18, bodySmall 13/400/18, overline 13/700/18 (capitals, letter spacing 1), badge 11/400/16. Headline and title use tabular figures (`theme.tabularVariants`).

### Spacing, radius, sizes

- Spacing: xs 4, sm 8, md 16, lg 24, xl 32.
- Radii: sm 8, md 12, lg 16, xl 24, full 100.
- Icons 16/20/24/32; avatars 30/40/56/80; field height 48; list row min 56; touch target 44; border width 1; opacity disabled 0.5, pressed 0.8.

### Logo and icon files

- Wordmark: `assets/images/Fixify.png` (2161×437; splash image at width 189, `app.json`).
- App icon: `assets/images/icon.png`; Android adaptive: `android-icon-foreground.png`, `android-icon-background.png`, `android-icon-monochrome.png` on `#006BAA`.
- Home banner photo: `assets/images/home-banner.png`; onboarding art: `assets/images/Onboarding_image_1..3.png`.

### Motion and feedback (`src/lib/motion.ts`)

- Press: cards and buttons sink to 0.97 on Material's fast spring (stiffness 1400, damping ratio 0.9); a ripple in `surface.subtle` on pressed surfaces.
- Pushed screens slide from the right; tabs cross-fade; the tab bar's pill indicator grows in over 200 ms.
- Cards fade in while rising (260 ms); a fresh diagnosis's observations stagger in 80 ms apart.
- Skeletons pulse (900 ms half-cycle).
- Sheets open on M3's emphasized decelerate curve (300 ms) and close on emphasized accelerate (200 ms), drag to dismiss.
- Success: `ui/SuccessMark` circle springs in, check follows, a ring spreads once.
- Before/after slider nudges to 35% and back once on appearing.
- Map pin lifts while the map moves.
- All of the above respect the system's reduce-motion setting (`ReduceMotion.System`).
- Haptics: one effect, Android `CONFIRM`, only after a server-confirmed success (`src/lib/haptics.ts`).
- AI analysis animation: there is no custom animation; it is a chat bubble with a small spinner and a progress line (§4.4). Lottie was removed (`docs/decisions.md`).

### Visual style

White, flat cards with a 1 pt `#DBDFE1` hairline and no shadow, on a light grey `#F5F7F9` page, with brand blue for primary actions and active states and green as a secondary accent (`PROGRESS.md` "Smoothness": "Flat cards: no shadow"). Type is Inter throughout with a short 10-step scale and capitalised overlines over grouped lists, following Material 3 patterns (tab indicator pill, list rows, sheets) adapted to the Figma file's palette.

## 8. Screenshot shot-list (story order)

1. **Welcome**: logo, "I need a provider" / "I'm a provider" (`/welcome`).
2. **Customer Home**: trade tiles, the "Ask Fixify AI" banner, and an "up next" card (needs a booked visit).
3. **Intake guide**: empty conversation with the starter chips (`/intake`, fresh session).
4. **Intake in progress**: a message with 2–3 photos and the "Fixify AI" bubble "Reading your … This usually takes 10–20 seconds."
5. **Diagnosis result**: high confidence, electrical trade, safety note, "What it noticed" with "See in photo", "Find providers".
6. **Photo with AI box**: the full-screen viewer with the box and caption.
7. **Provider list**: Electricians in a district, sort chips.
8. **Provider profile**: rating stat, rates, day chips with a time selected, "Request this time".
9. **Booking form**: address filled, map pin preview, Urgent on.
10. **Customer job, quote proposed**: status band, stepper at Requested, the quote card with Accept/Decline.
11. **Provider home**: To do tab with an urgent new request and today's visit card.
12. **Provider job brief**: customer photos as chat bubbles, AI diagnosis, parts list, "Send a quote" footer.
13. **Customer job, completed**: stepper all done, job record, before/after slider, timeline.
14. **Notifications feed** or **Review form with stars**.

## 9. UX decisions visible in the code

- **AI proposes, human confirms**: the customer can "Change trade"; confidence is always shown; the AI's box caption says "A suggestion, not a finding"; the provider re-quotes on site (`DiagnosisCard.tsx`, `docs/server-contract.md` "AI intake in the UI", `PROGRESS.md` PB2). A failed analysis never blocks booking: the customer picks the trade.
- **Call, not chat**: `CallButton` opens the dialer; chat is out of scope (`CLAUDE.md` "Out of scope", `docs/server-contract.md`).
- **Address required, pin optional**: `BookingFormStore.ts` validation; the pin is only for the provider's directions, never for search or distance (`docs/server-contract.md` "Where").
- **Server is the source of truth**: no optimistic updates; e.g. the availability switch shows only what the server answered (`AvailabilityStore.ts` header), haptics fire only after confirmation (`src/lib/haptics.ts`).
- **Cash only**: "Mark as paid (cash)" with a confirm naming the amount (`JobFooterAction.tsx`).
- **Irreversible actions confirm**: Start off-day, Complete, Mark paid, Decline quote, Cancel, New problem (`src/lib/confirm.ts`, `PROGRESS.md` UX3).
- **Disabled buttons explain why** ("Pick a time above.", `PROGRESS.md` UX7c).
- **Next-step line on every job** so an empty footer is explained (`shared/NextStepCard.tsx`, `PROGRESS.md` UX2).
- **"Your turn" ordering and tab badge**: jobs needing the user's action lead their tab (`src/lib/jobStatus.ts` `isYourTurn`).
- **Beirut wall-clock times, never UTC-shifted** (`src/lib/dateTime.ts`, `docs/decisions.md` "Times").
- **Accessibility**: touch targets 44, labels on touchables, contrast tested, reduce motion honoured, TalkBack labels on the stepper and slider (`src/theme/theme.ts`, `src/theme/contrast.test.ts`, `src/lib/motion.ts`).
- **Free map stack**: MapLibre + OpenFreeMap, no API key or billing (`docs/decisions.md`).

## 10. Numbers for slides

| Metric | Value | How measured |
|---|---|---|
| Route files | 39 (+6 layouts) | `find src/app -name '*.tsx'` |
| Screen component files | 76 `.tsx` in `src/screens/*/` | `ls` |
| UI primitives | 58 `.tsx` in `src/components/ui/` | `ls`, test file excluded |
| MobX stores | 30 (+ `PullState` helper) | `src/stores/*Store.ts` |
| API modules | 8 | `src/api/` |
| `lib` modules | 36 | `src/lib/`, tests excluded |
| TS/TSX lines, app code | ~23,650 | `wc -l` over `src/**` excluding tests (raw lines incl. comments and blanks) |
| TS/TSX lines, tests | ~12,160 in 61 test files | same |
| Jest tests | 1,217 in 61 suites (last recorded) | `PROGRESS.md` IN2 row; not re-run for this doc |
| Maestro flows | 9 browse flows, 11 write-path files | `.maestro/flows/`, `.maestro/write/` |
| Commits | 298 on `development` | `git log --oneline \| wc -l` |
| First / last commit | 2026-09-05 / 2026-11-23 | `git log` |
| Commits by month | Sep 12, Oct 20, Nov 266 | `git log --date=format:%Y-%m` |

## 11. Challenges (with evidence)

- **Role-based routing**: auth and onboarding are guard-driven with `Stack.Protected`, distinct paths per role, and `(tabs)` declared first so the group opens correctly (`src/app/_layout.tsx`, `src/app/(customer)/_layout.tsx` comment). Early unexplained wrong landings are logged in `docs/watch.md`.
- **Native library builds**: keyboard-controller and Lottie were installed and then removed because the local Gradle rebuild failed (full disk, locked cache); fixed by moving native builds to EAS (`docs/decisions.md` "Libraries").
- **Library compatibility on new RN**: `@gorhom/bottom-sheet` rejected (Reanimated 4 unsupported), so sheets are custom (`ui/Sheet.tsx`); MapLibre v11 not officially on RN 0.86 (`docs/decisions.md`).
- **Timezones**: the server sends Beirut wall-clock strings with no offset; the client never uses `new Date(string)` (`docs/decisions.md` "Times", `src/lib/dateTime.ts`), with a lint rule against time parsing (`PROGRESS.md` LR1).
- **Time edge cases**: requested times passing, running late, expired requests, long visits (`PROGRESS.md` "Times and reviews", commits `16db6bf`…`9efcbef`).
- **UI redesign from plain to polished**: a token-based foundation pass, a type scale of 10 variants, UI pass 2 and 3 (`PROGRESS.md` "UI foundation pass", commits `c499d52`, `7fa7ae1`); a deliberate departure from Figma for flat cards.
- **Figma API rate limit**: 429 responses delayed design diffs; done from PNG exports instead (commits `dcb060c`, `3c482ba`).
- **AI output robustness**: diagnoses are validated on arrival (`src/lib/diagnosis.ts` `isWellFormedDiagnosis`); photo boxes degrade to text when missing or invalid (`observationViews`).
- **Testing on a live server without writing to it**: Maestro browse flows refuse writes; write flows are gated (`package.json` `automation`, `.maestro/`, `PROGRESS.md` E1/E2).
- **Booking idempotency**: a timed-out booking that went through is an accepted risk (`docs/watch.md`).

## 12. Not done / known issues

- **Phone checks owed** for many built steps (e.g. AI1, AI3, SH2, RV1, BA1, CR1, H1, H2b, HX): `PROGRESS.md` status column. Several need writes on the live server, which are gated.
- **E2b Maestro write path**: built, phone runs owed (`PROGRESS.md` "Later").
- **SC3**: drop the clock fallback on accept once the live server has `REQUESTED_START_PASSED` [PLANNED] (`PROGRESS.md` "Times and reviews").
- **Server asks not built**: provider calling the customer (`customerPhone`), AI asking clarifying questions back, diagnosis rating, star histogram, jobs-completed stat (`PROGRESS.md` "UX pass", "UI pass 3").
- **UP9** waits on Figma node 26:9583; three Figma drift rows proposed, not built (commit `3c482ba`).
- **`ChipRow` set name** may not reach TalkBack (`PROGRESS.md` "Later").
- **Haptics untested on device** (`PROGRESS.md` HX).
- **No iOS, no dark theme, no push notifications, no chat, no in-app payments** (by scope: `CLAUDE.md`, `app.json`).
- **Booking without an idempotency key** (`docs/watch.md`).
- **Format check warnings** on md/config files and CRLF left alone (`PROGRESS.md` "Where the last session stopped").
- **Recommendations are a trade list, not a ranked match** (§4.6).

## 13. Demo script (about 4 minutes)

Two accounts needed: a customer and a provider whose trade and district match. Writes on the live server need Mahmoud's go; a run on `fixify_verify` avoids that.

**Customer (≈2 min)**

1. Open the app signed in as the customer: Home. Point at the trade tiles and the AI banner.
2. Tap **Ask Fixify AI** → the intake guide. Tap a starter chip or type "The kitchen socket sparks when I plug in the kettle".
3. Tap the photo button, add 1–2 photos, send.
4. Tap **Get diagnosis**. Show the "Fixify AI" bubble with the reading line while it waits (10–20 s).
5. On the result: read the confidence line and safety note; tap an observation's **See in photo** to show the box; back.
6. Tap **Find providers** → the Electrician list; tap a sort chip; tap a provider.
7. On the profile: show the rating and rates; pick a day chip and a time; tap **Request this time**.
8. On "Send a request": type an address, tap the map preview, drag the pin, confirm; turn **Urgent** on; tap **Send request** → "Request sent" → **See your job**.
9. Show the status band, the stepper at Requested and the next-step line.

**Provider (≈1.5 min)** (log out/in, or a second phone)

10. Jobs tab → To do: the urgent request leads. Tap it.
11. Scroll the brief: the customer's photos, the AI diagnosis, the parts list. Tap **Edit parts list** if time allows.
12. Tap **Send a quote**, enter a price, send. Back on the job: "Waiting for … to accept".

**Customer (≈30 s)**

13. Customer's job: tap **Accept** on the quote → stepper moves to Booked (haptic). Tap **Add to calendar** to show the filled-in event, back out.

**Provider finish (≈30 s)**

14. Provider's job: **Start job** (confirm), **Add before** photo, **Mark as complete** (confirm), **Mark as paid (cash)** (confirm) → completed sheet.
15. Customer: open the job → job record, **Leave a review**, 5 stars, submit → success mark.

## Things I was unsure about

- The AI model and prompt run on the server; nothing in the client names the model, so this doc doesn't.
- "Recommended providers" in the brief: the code shows a trade-filtered, sortable list, not a ranked recommendation. Labelled [PARTIAL] on that reading.
- "WhatsApp diagnosis share": the share goes through Android's general share sheet (WhatsApp would appear there if installed); no WhatsApp-specific code exists.
- Which steps are phone-verified comes from `PROGRESS.md`, not from running the app for this doc. The test count (1,217) is the last one recorded there; I didn't run jest.
- Line counts are raw `wc -l` (comments and blanks included), not prettier-formatted logical lines.
- Exact Home copy (e.g. the search placeholder) is taken from `PROGRESS.md` rows H1–H3 and H2b, not re-read in the screen file.
- The demo script's tap labels match the code's labels, but the run itself wasn't tried on the phone, and timings are estimates.
