# Decisions

Choices already made, with their reasons. Reopen one only with a new reason.

## Libraries

- **React Native Paper: not adopted** (C0-3, 2026-10-17). Its theme is the fixed Material 3
  role and type scale, so our tokens map onto it only partially; every component takes an
  open `style` prop, which our primitives forbid; 5.x is unverified on RN 0.86 and 6.x is an
  alpha with breaking changes. Primitives stay custom. A targeted library for one hard
  component (date picker, bottom sheet) needs its own decision.
- **`@likashefqet/react-native-image-zoom` 4.3.0: adopted** (U10c, 2026-11-07) for the
  full-screen photo viewer (`ui/PhotoViewer`): pinch and double-tap zoom on the UI thread over
  the Reanimated and Gesture Handler already installed. `react-native-awesome-gallery` needs
  Reanimated 3, and `react-native-image-viewing` was last published in 2022.
- **`react-native-keyboard-controller` and `lottie-react-native`: removed** (2026-11-11).
  Installed in V16a for the keyboard (V16b) and two animations (V15); both need a new native
  dev build, and the rebuild could not be made on this machine (a full disk, then a locked
  Gradle cache). V16b was reverted and both uninstalled. Keyboard handling stays on React
  Native's `KeyboardAvoidingView` in `ui/FormScrollView` and `ui/ChatComposer`. Any library
  with native code needs a working rebuild before it is reconsidered.
- **Native builds on EAS: adopted** (B1, 2026-11-14), replacing the local rebuild above.
  `eas.json`'s `development` profile builds a dev-client APK (`expo-dev-client`, the SDK 57
  version `expo install` picks) in Expo's cloud; `eas-cli` runs through npx at a pinned
  version, never installed. Same package `com.mahjooj.fixify`, signed with an EAS-managed
  keystore (so it can't install over the template-key APKs built before; the old app is
  uninstalled once). The native-library hold is lifted: a library with native code is still
  asked for in its step's plan, and takes a new dev build. `.env*` is gitignored, so never
  uploaded; a dev build reads its JS and env from Metro. The release APK is the `preview`
  profile (B2, 2026-11-15), its two public `EXPO_PUBLIC_*` values set in `eas.json`'s `env`
  (they are readable in any APK anyway) rather than as EAS environment variables.
- **`expo-calendar` ~57.0.6: adopted** (K1, 2026-11-15) for Add to calendar, through
  `expo-calendar/legacy`'s `createEventInCalendarAsync` only, wrapped in `src/lib/calendar.ts`.
  It opens the calendar app's own new-event screen, filled in; the user saves there, so the
  app asks for no calendar permission and never writes to a calendar itself. Native code, so
  it ships in a new EAS dev build.
- **`expo-audio` ~57.0.5: adopted** (voice notes VN-C1, 2026-12-01, Mahmoud) to record and
  play intake voice notes, wrapped in `src/lib/audio.ts`; not the deprecated `expo-av`. Stores
  own the recorder and player through the non-hook API (`new AudioModule.AudioRecorder`,
  `createAudioPlayer`, released by the owner), so no recording state lives in a screen. A
  remote clip plays with the bearer token in `AudioSource.headers`, so no file download and no
  `expo-file-system`. Recording uses a custom preset (AAC .m4a, mono, 44.1 kHz, 64 kbps): the
  Android `LOW_QUALITY` preset is AMR .3gp, which the server refuses. The plugin adds
  `RECORD_AUDIO`; `expo-image-picker` blocks it when its `microphonePermission` is `false`
  (`withImagePicker.js`), so that key was removed. Checked in the prebuilt
  `AndroidManifest.xml`, not `expo config --type introspect`, whose output showed a
  `tools:node="remove"` the real manifest doesn't have. `enableBackgroundRecording` stays at
  its default. Native code, so it ships in a new EAS dev build. Voice notes play with the
  ringer on silent or vibrate (2026-12-12, Mahmoud): Android's silent mode mutes rings and
  notifications "without affecting media playback" (AOSP audio terminology), and a note is
  played on purpose. On Android, `setAudioModeAsync` resets every field a call leaves out
  (expo/expo#52315, sdk-58), and a reset `playsInSilentMode` left notes silent on a phone set
  to silent. So every call passes the full mode (`lib/audio.ts` `PLAYBACK_MODE`), and
  `prepareToPlay` sets it before each clip opens.
- **`expo-keep-awake` ~57.0.2: adopted** (VN-C3a1, 2026-12-02, Mahmoud) to keep the screen on
  while a voice note records, and only then, through `src/lib/audio.ts` `startRecording`. A
  phone left alone for up to 60 s while someone talks would otherwise dim and lock, and a
  locked app stops recording. It was already in `node_modules` (a dependency of `expo`), so
  `npx expo install` added it as a direct dependency. Native code: it ships in the new EAS dev
  build that voice notes already need.
- **`expo-haptics` ~57.0.3: adopted** (UI pass 3 HX, 2026-11-17, Mahmoud) for one effect,
  Android's `CONFIRM` through `performAndroidHapticsAsync`, wrapped in `src/lib/haptics.ts`
  and called by stores only after the server confirmed: a quote accepted, a job completed, a
  job marked paid, a diagnosis arrived, a booking sent (RV1, 2026-11-21). One exception
  (VN-C3a1, 2026-12-02, Mahmoud): `recordingHaptic`, `TOGGLE_ON` and `TOGGLE_OFF` when a voice
  note starts and stops, since the phone is at the mouth and the change can't be seen. Android's haptics
  principles: less is more, the platform's constants, the same effect for like moments. Native code, so it ships in a new
  EAS dev build. Loaded with `import()` on the first call, not at the top: it looks up its
  native module on load, so a build made before it would fail on start; there the call fails
  and is dropped.
- **`@maplibre/maplibre-react-native` 11.5.1: adopted** (M1a, 2026-11-15) for the map picker,
  pinned exactly and wrapped in `ui/MapView`, the only map library. MapLibre Native with
  OpenFreeMap's `liberty` style: free, no key, no billing (Google Maps SDK and Mapbox need a key
  and billing). v11 runs on the New Architecture only; its examples are on RN 0.83 (the move to
  0.86 is an open PR, #1713), so the EAS build is the compatibility test. MapLibre's attribution
  button and logo are off; the attribution OpenFreeMap asks for is text under the map, opening
  OpenStreetMap's copyright page. Its config plugin is in `app.json`. Native code, so it ships
  in a new EAS dev build.
- **`expo-location` ~57.0.23: adopted** (M1a, 2026-11-15) for "Use my location" (M1c),
  installed in M1a so one EAS build carries both. Foreground only: its plugin turns background
  location and the foreground service off, so Android asks for `ACCESS_COARSE_LOCATION` and
  `ACCESS_FINE_LOCATION` only, and only when the button is tapped.
- **`react-native-view-shot` 5.1.0 and `expo-sharing` ~57.0.26: adopted** (SH1, 2026-11-20,
  Mahmoud) to share the intake's diagnosis as an image, both through `src/lib/share.ts` only:
  `captureRef` turns the share sheet's preview into a PNG and `Sharing.shareAsync` opens
  Android's share sheet with it. React Native's own `Share` sends text only, so it stays as the
  fallback. Installed with `npx expo install`; `expo-sharing`'s config plugin is in `app.json`.
  Native code, so they ship in a new EAS dev build; loaded with `import()` on the first call,
  as `expo-haptics`, so an older build shares the text instead of failing on start.
- **Reanimated: in use** (`react-native-reanimated` 4.5.1). `src/lib/motion.ts` (press
  springs, card fade-ins, L3) and the image-zoom viewer depend on it. A design skill
  recommending a different animation library does not override this.
- **`@gorhom/bottom-sheet`: not adopted** (3a, 2026-11-14). Its latest release (5.2.14,
  2026-05-09) is written for Reanimated 3; Reanimated 4 support is an unmerged PR (#2727), and
  a project on Expo 57 with Reanimated 4.5.1 reports it incompatible (ankhorage/surface#163).
  Expo Router's `formSheet` is a route, and has an open Android detent bug. Sheets are
  `ui/Sheet`: RN's `Modal`, Reanimated and Gesture Handler, all installed.
- **Not used:** Tailwind, NativeWind, styled-components, React Native Reusables, Tamagui, any
  UI component library, axios.

## Times

- **One conversion out of wall-clock time** (K1, 2026-11-15). The phone's calendar takes
  instants, so `lib/dateTime` `wallClockToInstant` turns a visit's Beirut wall-clock time into
  one, reading the offset for `Asia/Beirut` through `Intl` (UTC+2 in winter, +3 in summer,
  DST-safe, tested on both switch days). It is the only UTC conversion in the app, and only
  `lib/calendar.ts` calls it; everything else still parses and formats wall-clock digits
  without shifting them. It relies on Hermes's `Intl` knowing `Asia/Beirut`; if it doesn't,
  the formatter throws and the screen shows "Couldn't open your calendar."

## Deliberate catches

The "no empty catch, no swallowed promise" rule has these exceptions only:

- **`OnboardingStore`'s storage catches** (`stores/auth/OnboardingStore.ts` `hydrate`, `selectRole`, `completeOnboarding`). The
  in-memory state is already correct for the session; a failed write only means onboarding
  may show again on the next launch, and a failed read falls back to showing onboarding. No
  user data is lost and the server isn't involved.
- **`DistrictStore`'s storage catches** (constructor, `hydrate`, `select`). A failed read or
  write means the customer picks a district again; a failed removal of the old shared
  `customer.district` key leaves stale data nobody reads.
- **The customer's district is kept per account on the phone, and survives sign-out** (DS1,
  2026-11-29). It was one device key deleted on every sign-out, so logging out and back in
  lost it. The server has no column for it and Mahmoud chose no migration for now, so it is
  stored under `customer.district:<userId>`, read again on every sign-in (a `reaction` on
  `authStore.user`), and `reset()` clears only memory. The exception to "sign-out clears user
  data": the value is keyed to its account, so it is never shown to another one. It doesn't
  follow the account to another phone or a reinstall; a `users.district` column would.
- **`IntakeStore`'s storage catches** (`send`, `restore`, `reset`; IN2, 2026-11-21). The kept
  session id only brings an unbooked conversation back after the app closes. A failed write
  means it won't come back; a failed read opens a fresh conversation, as on a first launch; a
  failed removal leaves an id the server refuses as `NOT_FOUND` for anyone else, and the store
  drops it then. The conversation itself lives on the server either way.
- **`FontStore.load`'s catch** (`stores/app/FontStore.ts` `load`). The fonts are bundled assets, so a failed
  load leaves the app in the system font, which the user can't act on; the store records
  `didFail` and the app opens anyway.
- **`lib/location`'s catches** (`location.ts`, `lastKnownPoint` and `locate`). A position the
  phone can't give is an outcome, not a failure: on opening, the map picker falls back to
  Beirut; on "Use my location", it says it couldn't find you and the customer moves the map by
  hand. No data is lost and the server isn't involved.
- **`lib/haptics`' catch** (`haptics.ts`, `confirmHaptic`). The vibration follows an action
  the server already confirmed and the screen already shows; a phone that can't vibrate, or
  a call that fails, loses nothing, so the promise is caught and dropped.
- **`lib/audio`'s recorder catches** (`audio.ts`, `startRecording`; VN-C3a1, 2026-12-02).
  Turning keep-awake on or off can fail (no activity, already off): the screen then times out
  as usual, which the user can't act on. Stopping a recording that is being discarded can
  fail: nothing was going to be kept, and the recorder is released either way. A failed start
  or a failed stop of a clip being kept is not caught here; `IntakeStore` shows it.
- **`lib/share`'s capture catch** (`share.ts`, `captureImage`; SH1, 2026-11-20). A view that
  can't be captured, a phone that can't share a file, or a build without the libraries is an
  outcome, not a failure: the diagnosis is shared as text instead, so the customer still
  sends it. A failure of the text share itself is not caught here; `DiagnosisShareStore`
  shows it.
- **The splash screen's catches** (`app/_layout.tsx`, `preventAutoHideAsync` and `hideAsync`;
  LR1, 2026-11-20). Either can reject (no splash registered, already hidden); the app starts
  either way, so the rejection is logged with `console.warn` in development only and
  otherwise dropped.

## Lint (LR1, 2026-11-20)

`eslint.config.js` turns CLAUDE.md's mechanical rules into errors, with typed linting
(`projectService`) on `src/`:

- **Promises.** `no-floating-promises`: an action's promise is awaited, or marked `void`
  where it is fired and forgotten. `no-misused-promises` runs with
  `checksVoidReturn.attributes: false`, for this reason: store actions called from the UI
  never reject: every await is inside a try/catch that sets the store's error and never
  rethrows, or awaits another action that obeys this rule. Code before the try is
  synchronous and does no I/O (guards, field writes, pure helpers). A throw there is a bug
  and is meant to surface, not be caught as a user-facing error. This is why
  no-misused-promises runs with attributes: false. Every action reached from the UI was
  audited against this on 2026-11-20 (all held). `helpers/PullState.run` has no catch of
  its own: it passes a rejection through, so callers must pass loads that obey the rule.
- **Switches.** `switch-exhaustiveness-check` with `considerDefaultExhaustiveForUnions:
  false`: a switch over a server vocabulary lists every value and has no `default`, so a new
  status fails lint and `tsc`.
- **Banned:** `any` and `@ts-` comments; `fetch` outside `lib/apiClient.ts`; `new Date(x)`,
  `Date.parse` and `toISOString` outside `lib/dateTime.ts` and tests; hex colours outside
  `src/theme/`; a number above 0 on a spacing, type or radius key; a `Pressable` without
  `accessibilityRole` or `accessibilityLabel`; in screens and routes, React Native's `Text`,
  `TextInput`, `Button`, touchables, `ActivityIndicator`, `RefreshControl`,
  `KeyboardAvoidingView` and `Keyboard` (type imports allowed), and Expo template files.
- **`import/namespace` off in `src/lib/audio.ts` only** (VN-C3a1, 2026-12-02). expo-audio
  re-exports its native module (`AudioModule.d.ts`: `const _default: NativeAudioModule`) as
  `AudioModule`; the import plugin follows the re-export, finds only `default` in
  `AudioModule.js`, and reports `AudioModule.AudioRecorder` missing. A false positive: the
  type has `readonly AudioRecorder`, and tsc checks the member.
- **Cost:** typed lint takes `eslint src` from about 15 s to about 26 s.

## Hooks (HK1, 2026-11-21)

`.claude/settings.json` runs two Claude Code hooks in every session started in this repo, so
the rules memory alone kept are refused or checked as they happen:

- **Guard** (`.claude/hooks/guard.mjs`, before a shell command, Edit or Write): refuses, with
  the reason, `git checkout`, `switch`, `merge`, `rebase`, `push` and naming, deleting or
  renaming a branch; any write into `fixify-server` (Edit, Write, redirects, `sed -i`, file
  cmdlets, git writes, `npm install`); edits to `.env*`; and `sed -i`, heredocs, redirects
  and `Set-Content` into `src/`. Quoted text (commit messages) is not read as a command.
  Patterns, not a parser: a phrasing it doesn't know gets through, so it is a net, not a
  guarantee.
- **Check** (`.claude/hooks/check-file.mjs`, after an Edit or Write of `src/**/*.ts(x)`):
  prettier (line endings left to git) and eslint on that file, failures fed back at once.
- **Cost:** about 10 s after each source edit, most of it typed eslint. If that proves too
  slow, the check keeps prettier only and eslint stays at Verify.

## Hidden dev warnings (LB1, 2026-11-21)

- **expo-router's "Can't perform a React state update on a component that hasn't mounted
  yet"**, hidden in `src/app/_layout.tsx` with `LogBox.ignoreLogs`. On Android, a start from a
  link (Maestro's `openLink`) can have `useLinking`'s `getInitialURL().then` record the link
  in the navigation container's state before it mounts ([expo/expo#50282](https://github.com/expo/expo/issues/50282)).
  Unchanged through 57.0.31; 58.x rewrites it. The red toast covered the tab bar and failed a
  Maestro write run. It still prints in Metro's log, and the same text from our own code is
  hidden from the toast too. Remove on SDK 58.

## Primitives

- **`ui/RefreshControl` forwards `children` and `style`** (2026-11-17). On Android, a
  `ScrollView` with a `refreshControl` clones that element with the native scroll view, the
  screen's whole content, as its children and its own layout style. UP4's wrapper (`cf4142c`)
  took only `refreshing` and `onRefresh`, so every screen with pull-to-refresh (`Page`, the job
  lists, Home, the provider list, Notifications) rendered blank above the tab bar, with no
  error. The two props are set by `ScrollView` only, never by a screen, so the "no `style` on
  a primitive" rule still holds for screens.

## Stores

- **A form that leaves on success stays submitting** (CR1, 2026-11-28). Saving a real change
  in Your details crashed Android: `addViewAt: cannot insert view [..] into parent [..]: View
  already has a parent`. Fabric moved the name field's `ReactEditText` out of its field box in
  the one commit that both re-enabled the form (`isSubmitting` false: the box's opacity, the
  inputs' `editable`, the button's label) and popped the screen with `router.back()`. A Save
  with nothing changed popped without re-enabling and never crashed. So `ProfileFormStore`
  clears `isSubmitting` only on failure and on the next `open()`, and the screen leaves still
  disabled. `CategoriesFormStore` (Trades and rates) does the same (CR2, 2026-11-29): its
  Save had the same shape, the rate fields' `editable` and the button re-enabled in the pop.
  CR3 (2026-11-29) puts the rule in `helpers/LeavingSubmit`, held by every form whose screen
  goes back on success: Your details, Trades and rates, Working hours, Parts, Quote, Follow-up,
  New time / Move visit, and the provider's district list (`AvailabilityStore.areaSaving`; its
  spinner stays until `openArea()`). Nothing else visible changes in the pop either: Quote,
  Follow-up and Reschedule keep their fields and chosen time, and the next `open()` clears
  them. Not covered: the customer's retime from the provider profile, whose button reads
  `JobStore.actionInFlight`, shared with the job screen's own actions.

## Process

- **Edit with the Edit tool, never with scripts.** A scripted replace corrupted the login
  screen in C0-3.
- **Distinct paths per role.** Two route groups cannot resolve to the same path (Expo Router
  throws on conflicting patterns), so the customer side owns `/`, `/jobs`, `/account`,
  `/district`, `/providers`, `/book`, `/intake` and `/review`, and provider screens use other
  paths.
- **Maestro for phone checks: adopted** (2026-11-17). A CLI installed on the PC, not an npm
  dependency. The flows in `.maestro/` drive the dev client on the phone against live, so they
  only browse: forms stop before Send, and `run-all.sh` refuses any flow that taps a label
  that writes. Each flow records a video and screenshots every screen into `e2e-output/`
  (gitignored). TalkBack's announcements still need a human.
  E1 (2026-11-18): each flow starts with `subflows/ensure-*`, which reuses the session an
  earlier flow left and logs in only when the right home isn't there, so a full run logs in
  once per account; `npm run automation -- 01 04` runs only those flows from `config.yaml`.
  A fresh start is `clearState` plus one dev-client link with `disableOnboarding`,
  `disableAutoLaunch` and `disableFab` (Expo's flags for automation: no first-run sheet, no
  dev menu, no gear); `launchApp` is refused because it grants the app every permission, and
  the phone guard refuses any other command that changes the phone's settings. Samsung Pass's
  save prompt, which covers the app after a password form, is dismissed by
  `subflows/dismiss-save-prompt.yaml` (Cancel by id; taps by id or point are refused unless
  allow-listed). Flows target visible text: `ui/ChipRow`'s set names aren't in Maestro's
  hierarchy. One run at a time, and Maestro's phone helpers are stopped before and after.
  E2a (2026-11-18): flows 07 (customer Notifications, Jobs tabs, a job, Account) and 08
  (provider: a completed past job, Notifications, Reviews, Account, Working hours, Trades and
  rates) only look; `subflows/open-provider-profile` is the Home → profile path 02 uses (01
  keeps its own steps for its provider-list checks). A section is checked before the scroll
  that can push it off screen. `run-all.sh` requires only the `${MAESTRO_*}` values the chosen
  flows and the subflows use. A Metro left running for hours can slow down until the dev client
  never loads (2026-11-18: idle at a full core, manifest 10–18 s, a blank app); a fresh
  `npm run phone` answers in under a second.
  E2c (2026-11-20, from a review against Maestro's docs): the live guard checks every tap
  command (`tapOn`, `doubleTapOn`, `longPressOn`), case-blind since the docs don't say whether
  text matching is, plus `ROLE_BUTTON`'s values; it refuses a tap on a `${…}` label other than
  `ROLE_BUTTON`, `MAESTRO_TRADE` and `MAESTRO_BOOK_PROVIDER`, and any `pressKey` (no label to
  check; Enter can submit a form). A job list waits for a card or its empty message before its
  first screenshot (the tabs only filter jobs loaded once). Not taken: `testID` selectors (a
  `ui/` change, and the guard reads labels), `containsDescendants` for 08's card pick (whether
  Maestro sees text under a labelled card isn't documented), `onFlowComplete: stopRecording`
  (what a failed flow does to an open recording isn't documented). `hideKeyboard` presses back
  on Android, which would leave a screen with no keyboard up; kept while runs pass.
  E2b-1 (2026-11-20, writes on live, approved by Mahmoud): `.maestro/write/`, run only by
  `npm run automation -- --write` (cleanup, then W1) or `-- --clean` (cleanup alone), never
  from `config.yaml` (`excludeTags: writes`, and its `flows:` list names only `flows/`). Each
  write run gets a new tag, `Maestro run <YYYYMMDD-HHMMSS>`, put in the intake message (a
  customer's card reads out the description) and the address (a provider's card reads out the
  address), so a later part and the cleanup find the job by text, with no id passed between
  flows. The cleanup cancels, as the customer, every open card under Requests and Booked with
  "Maestro run" in it (cards on screen only, at most 10 a tab); a run that fails after
  "complete" leaves a completed, unreviewed tagged job, accepted. Every guard reads `write/`
  too, and only `write/` may tap the labels in `WRITE_TAPS`, exactly as written; writes run
  only when both accounts are in `MAESTRO_WRITE_ACCOUNTS`. W1 changes the AI's trade to
  `MAESTRO_TRADE` by hand when it suggests another (or none), so the booking reaches
  `MAESTRO_BOOK_PROVIDER`; it waits up to 90 s for the diagnosis.
  E2b-2 (2026-11-20): W2 Elie quotes $25, W3 the customer accepts, W4 Elie starts, completes
  and marks paid, W5 the customer reviews 5 stars, "Good job."; `write.yaml` runs the cleanup
  and W1–W5, a fresh login at each switch of account. Each part finds the job by its tag in the
  tab it should be in, or the next one, and writes only while the button that starts its write
  shows; otherwise it checks the result is there, so a rerun after a failure picks up where it
  stopped. A refused accept (409) fails W3, never retried. The guard's write labels gain the
  confirm buttons (`Send quote`, `Start now`, `Mark complete`, `Mark paid`). Every write run
  leaves a completed, paid, reviewed job and a 5-star review on Elie's public profile (no
  delete exists); accepted (Mahmoud, 2026-11-20). E3a: a tap on `${MAESTRO_RUN_TAG}` is
  allowed in `write/` only, since run-all.sh makes the tag for a write run alone.
  E3f (2026-11-20, from an edge-case review before the first phone run): the cleanup cancels
  only a job not already "Cancelled" (cancelling updates the job screen, not the list, which
  refetches on focus and can briefly offer the cancelled card again); W3 checks the accept by
  "Accept" gone, since the stepper always shows "Booked"; W2–W5 scroll to the run's card before
  deciding it is in the other tab (other jobs can push it below the fold); `ensure-customer`
  scrolls Home back up only on a customer screen with the tab bar, so a switch from the
  provider or a signed-out start skips its 15 s. Not built until timed on the phone: switching
  accounts by Log out instead of a fresh start.
  E3b (2026-11-20): flow 09 opens the customer's district picker, "Your details" and the
  booking form's map pin, looking only: no district picked (kept on the phone), nothing saved,
  "Use my location" never tapped (it asks for the location permission), the form left unsent.
  E3c (2026-11-20): flow 10 opens the provider's district list, a working-hours time picker or
  a day's hours (whichever the account's week shows: the same hours every day, or a row per
  day) and "Your details", looking only: a district tap saves at once, so none is tapped; no
  time picked, nothing saved. `/activity` is the Notifications 08 already opens.
  E3d (2026-11-20, Mahmoud: option A): flow 05 goes; its checks are W3b in the write run, on
  the run's booked job: the provider pauses (about 2 minutes, approved), the home's notice and
  the provider's New time form show the not-accepting sentence (LT2), the notice's label has no
  doubled period (LT5), the parts form opens, and they accept again. The follow-up form, LT2's
  third place, shows only on a job under way (`ProviderJobStore.canAddFollowUp`), so it stays a
  hand check rather than stretching the pause through W4's start (option B, not taken); it
  shows the same `NOT_ACCEPTING_MESSAGE`. The switch is read by its checked state, the saved
  value. `write/resume-accepting` switches the provider back on when a run left them paused; it
  runs first in `write.yaml` (a paused provider would stop W1's booking) and in the new
  `write/clean.yaml` (`--clean`), at the cost of one more login a run, and it also undoes a
  pause set by hand on the demo provider. W3 also opens the customer's New time form, unsent.
- **Out of scope by decision**: the list in CLAUDE.md. The map-pin booking address asked for
  on 2026-11-07 would reverse it and sits under Later in PROGRESS.md.
