# UI research 2: smoothness and "too boring" (2026-11-10)

Research only, approved 2026-11-10. No code was changed. File:line references are as of
`be043db`. Nothing here was measured on the phone: every smoothness cause below is read from
the code and the docs, and is a suspect until the perf monitor says so (section 1.6).

## 0. What could not be verified

- **m3.material.io returned no content** (JavaScript-rendered; all 11 pages tried). M3 values
  below come from Google's Android implementation docs (`material-components-android`
  `Motion.md`, `Shape.md`, `Typography.md`, `Color.md`), developer.android.com and
  design.google. Not retrieved at all: M3 state-layer opacities, the M3 Expressive blog's named
  tactics, the elevation dp scale, M3's wording on skeleton loaders.
- **What the native stack's default animation looks like on Android** is not documented: React
  Navigation only says it "will vary depending on the OS version and theme".
- **Thumbtack and TaskRabbit app screens**: no linkable source. Both Play Store pages and
  Thumbtack's design blog returned nothing. What follows uses Thumbtack's public design system
  (Thumbprint) and TaskRabbit's public web pages, not their apps.
- **From memory, not from a fetched page** (marked "unverified" where used): that React
  Native's `KeyboardAvoidingView` on Android moves only after the keyboard has finished
  opening; that Reanimated's `LayoutAnimationConfig skipEntering` exists; the cost of a
  64-blur `boxShadow` on Android.
- Two fetched pages were read partly through a summary (React Navigation native stack past
  ~40k characters; Reanimated entering/exiting past ~40k).

## 1. Smoothness

### 1.1 Screen transitions

Code:
- No `Stack` sets `animation` (`src/app/_layout.tsx:53`, `screens/shared/pushedScreenOptions.ts:7-16`,
  `(onboarding)/_layout.tsx:10`), so every push uses the platform default.
- Both `Tabs` layouts set only `headerShown` (`(customer)/(tabs)/_layout.tsx:15`,
  `(provider)/(tabs)/_layout.tsx:16`), so a tab switch is an instant cut. Only the tab bar's
  pill animates (`lib/motion.ts:29`, 200 ms).
- `predictiveBackGestureEnabled` is `false` (`app.json:20`).

Sources:
- React Navigation native stack, https://reactnavigation.org/docs/native-stack-navigator/ :
  `default` is "the platform default animation"; on Android "the animation … will vary
  depending on the OS version and theme". `slide_from_right` "Slide the new screen in from the
  right". `animationDuration` is "Only supported on iOS": on Android the duration can't be set.
- React Navigation bottom tabs, https://reactnavigation.org/docs/bottom-tab-navigator/ : "By
  default, switching between tabs doesn't have any animation." `fade`: "the new screen fades in
  and the old screen fades out". `shift`: "the screens slightly shift to left/right".
- Material motion (Android docs), https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md :
  four patterns: container transform, shared axis (forward and backward), fade through (top
  level), fade. Fade through for bottom-navigation destinations (from the summarised part of
  the page). "Duration should increase as the area/traversal of an animation increases."
- Thumbprint motion, https://thumbprint.design/guidelines/motion : "We generally recommend
  using the stock animations" for page transitions, because they are conventions.
- Expo Router stack, https://docs.expo.dev/router/advanced/stack/ : a white flash between
  screens "usually means the navigation stack is using a light background while your app uses"
  another; its fix is the navigation theme's background.

Maps to: no token; two navigator options.

Proposed:
- Tabs: `animation: 'fade'` on both `Tabs` (Material's fade through for top-level
  destinations). This is the one certain gain: today it is a hard cut.
- Stack: try `animation: 'slide_from_right'` in `pushedScreenOptions` and the root auth
  screens, and keep it only if it feels better than the default on your phone. The docs can't
  tell us what your phone's default looks like, and Thumbprint argues for stock. A one-line
  A/B.
- Not proposed: predictive back (no source covered it).

### 1.2 Press feedback

Code: three different responses to a finger.
- Scale spring, no colour change: `Button.tsx:57-62`, `Card.tsx:40-45` (`PRESS_SCALE` 0.97,
  `PRESS_SPRING` damping 18 / stiffness 320 / mass 0.6, `lib/motion.ts:17,20`).
- Ripple: `ListRow.tsx:82`, `SegmentTabs.tsx:32`, `PillTabBar.tsx:43`, `SwitchRow.tsx:37`.
- Opacity 0.8: `Chip.tsx:35`, `DayChip.tsx:30`, `Link.tsx:46`, `SelectRow.tsx:21`,
  `NotificationBell.tsx:21`, `HeroHeader.tsx:48,71`, `StarInput.tsx:33`, `ChatComposer.tsx:64`.

Sources:
- Material motion (Android docs, URL above): springs in three speeds; "Small component
  animations like switches should use the fast spring". Fast spatial spring: damping ratio 0.9,
  stiffness 1400.
- React Native Pressable, https://reactnative.dev/docs/pressable : `android_ripple` takes
  `color`, `borderless`, `radius`, `foreground` (draws the ripple on top of the view), `alpha`.
  `unstable_pressDelay` waits before `onPressIn`. The page says nothing on a press delay inside
  scroll views.
- Thumbprint motion (URL above): "quick but not jarring"; short durations for small items.
- M3 state layers: not retrieved.

Finding: our press spring is softer and bouncier than Material's fast spring. Its damping
ratio is 18 / (2·√(320·0.6)) ≈ 0.65 against Material's 0.9, at under a quarter of the
stiffness. That reads as a slow, slightly wobbly press.

Maps to: `lib/motion.ts` values (product choices, not theme tokens); ripple colour from
existing tokens (`surface.subtle` on white, as the rows use; `primary.deep` on a primary
button).

Proposed:
- `PRESS_SPRING` → stiffness 1400, damping 67, mass 1 (ratio 0.9, computed from the Material
  values). One line; felt on every button and card.
- One press language: `Button` and pressable `Card` keep the sink and gain a ripple
  (`foreground: true`); `Chip`, `DayChip` and `SelectRow` move from opacity to the ripple.
  `Link`, the bell and stars stay on opacity (text and icon targets with no surface to ripple).
  Unverified: how `foreground` ripple clips on a rounded card with a `boxShadow`; a phone check.
- Phone question, not a proposal yet: does a job card sink when you start scrolling the list
  with your finger on it? If yes, `unstable_pressDelay` on `Card` is the documented fix.

### 1.3 Loading → content

Code:
- First loads show a centred `Spinner` (`LoadState.tsx:12`, `Spinner.tsx:9`), then the whole
  content replaces it in one frame.
- Every `Card` then runs `CARD_ENTERING` (`FadeInDown` 260 ms, `lib/motion.ts:23`,
  `Card.tsx:31,38`) at the same moment, with no stagger. On a job screen that is 5–8 cards.
- `NextStepCard` is keyed by its text (`NextStepCard.tsx:20`), so it fades in again on each
  confirmed change. That one is intended.

Sources:
- Thumbprint loaders, https://thumbprint.design/guidelines/loaders : skeleton loaders "when the
  layout of the content to be rendered is known in advance"; "studies indicate that skeleton
  loaders can reduce the user's perceived loading time".
- NN/g Skeleton Screens 101 (already in `docs/ui-research-2026-11-10.md` B3).
- Reanimated entering/exiting, https://docs.swmansion.com/react-native-reanimated/docs/layout-animations/entering-exiting-animations :
  `.delay(ms)` exists; no stagger helper. Build animation objects outside components (we do).
- Reanimated accessibility, https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility :
  with reduce motion, entering animations jump to their end. Ours already use
  `ReduceMotion.System`.
- Material motion (URL above): entering elements use a decelerate easing.

**V5 already covers** the spinner-to-content jump on the 4 list screens (V5a) and both job
screens and the provider profile (V5b). One thing to add to V5's plan, not a new step: content
that replaces a skeleton should not also rise 260 ms, or the swap pops twice. Reanimated's
`LayoutAnimationConfig skipEntering` is the likely tool (unverified against the docs).

### 1.4 List scrolling

Code:
- `JobList.tsx:47-63` and `ProviderListScreen.tsx:137-149`: `FlatList` with defaults, memoised
  items (`JobCard.tsx:44`, `ProviderCard.tsx:42`), stable `onPress`.
- Each item is a flat `Card`: a `boxShadow` of blur 64 at 16% (`theme.ts:245`,
  `Card.tsx:72`) plus the entering animation.
- 23 places draw that shadow through a flat card or a `Section` card; `ProfileHeader.tsx:69`
  too.

Sources:
- React Native FlatList configuration, https://reactnative.dev/docs/optimizing-flatlist-configuration :
  defaults `initialNumToRender` 10, `windowSize` 21, `maxToRenderPerBatch` 10; items should be
  light and memoised; `getItemLayout` only for fixed heights (ours vary).
- Reanimated performance, https://docs.swmansion.com/react-native-reanimated/docs/guides/performance :
  "no more than 100 components for low-end Android devices"; transform and opacity are the
  cheap properties (ours are); for lower FPS while scrolling on the new architecture, static
  flags such as `USE_COMMIT_HOOK_ONLY_FOR_REACT_COMMITS`; for many simultaneous animations
  `ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS`. The page does not mention shadows.
- `react-native-best-practices` skill: measure first; FlashList for long lists.

Reading:
- The lists are short (one customer's jobs, one district's providers) and already follow the
  FlatList advice. FlatList tuning props would change nothing visible, and FlashList is not
  justified without a measurement. **Not proposed.**
- Suspects, in order: (1) a very large blurred shadow on every card, drawn while cards animate
  and scroll (cost unverified); (2) ten cards animating opacity and position at once on first
  render, and later items animating as they mount off-screen.
- The surface change in 2.3 would remove suspect 1 as a side effect. Suspect 2 is a small
  primitive change (1.6 decides whether it is worth it).

Questions for you, not decisions: FlashList (a library); the Reanimated static flags (build
config, needs a rebuild).

### 1.5 Keyboard

Code:
- `FormScrollView.tsx:20-23` and `ChatComposer.tsx:93-96`: `KeyboardAvoidingView`
  `behavior="padding"` with the header height as offset. This is exactly what Expo's guide
  describes for edge-to-edge Android.
- `FormScrollView.tsx:35-37`: the content is `flexGrow: 1` with `justifyContent: 'center'`. On
  a short form (login, sign-up, your details, review) the content is centred in the space
  left, so when the keyboard takes half the screen the whole form re-centres and jumps up.

Sources:
- Expo keyboard handling, https://docs.expo.dev/guides/keyboard-handling/ : "On Android, Expo
  apps are edge-to-edge, so the window no longer resizes for the keyboard"; set `behavior`;
  pass `useHeaderHeight()` as the offset. `KeyboardAvoidingView` "is excellent for prototyping,
  but … is not very customizable"; for more it recommends `react-native-keyboard-controller`
  (needs a dev build and Reanimated).
- Reanimated `useAnimatedKeyboard`, https://docs.swmansion.com/react-native-reanimated/docs/device/useAnimatedKeyboard :
  deprecated in 4.x; it also points to `react-native-keyboard-controller`.
- React Native KeyboardAvoidingView, https://reactnative.dev/docs/keyboardavoidingview : says
  nothing about animation or Android timing.

Reading:
- Our setup is the documented basic one, so there is nothing to "fix" inside it. If the chat
  composer hops up after the keyboard has opened instead of riding with it (unverified; a phone
  check), the only documented cure is `react-native-keyboard-controller`: **a library and a
  native rebuild, so your decision**, and I would not take it two days before the APK.
- The re-centring jump is ours and needs no library: top-align the content of
  `FormScrollView`. It changes where short forms sit when the keyboard is closed (login and
  sign-up are centred in "Signup + Onboarding.png"), so it is a design question.

### 1.6 What to read on the perf monitor

Dev menu → Show Perf Monitor. A dev build's JS figure is pessimistic; the release APK is the
real judge. Four readings, UI and JS fps each:

1. Jobs list, scrolling fast up and down for 5 seconds.
2. Tapping a job card until the job screen has settled.
3. Jobs tab on first open after launch (spinner → cards).
4. Intake chat: tapping the message field until the keyboard is fully open.

What each would decide: UI fps dropping in 1 → the shadow (2.3) and the Reanimated flags; JS
fps dropping in 2 or 3 → the simultaneous card animations (V12); only 4 bad → the keyboard
library question. All near 60 → the remaining "less smooth" is the missing tab transition, the
soft press spring and the spinner swap, which V7, V8 and V5 cover.

## 2. "Too boring"

Sources compared against: `../fixify-design/` "Home (1).png" (node 32:5579), "Tasker list.png"
(24:3300), "Tasker's Profile.png" (24:6002), "Scheduled appointments with tasker.png". Values
read from the PNGs are estimates. Screens read: `CustomerHomeScreen`, `JobList` + `JobCard`,
`JobScreen`, `ProviderHomeScreen`, `ProviderProfileScreen` + `ProfileHeader`, `ProviderCard`.

### 2.1 What makes it read as generic

1. **One size of everything.** Of the single-line `Typography` uses, `bodyM` (14) is 58; all
   the rest together are about 90, nearly all between 11 and 17. Outside the blue bands the
   largest text on a screen is 17. `heading2` (24) is used 5 times and `display` (30) once.
   The scale has 18 variants over 10 sizes and all 5 Inter weights.
2. **One surface.** Every group is the same white card, radius 16, same shadow
   (`Card.tsx:69-73`); nothing on a screen is contained more strongly than anything else.
3. **Grey people.** Avatars are initials on grey (`Avatar` `subtle`); the design has a photo
   on every card, which is most of the colour in "Tasker list.png". The server has no photos.
4. **Key figures don't lead.** On `ProviderCard` the price is `heading7Bold` 15, the same as
   the name (`ProviderCard.tsx:52,66`); the design's price is visibly larger than anything else
   on the card. On the job screen the visit's day and time are 12 px detail rows
   (`JobScreen.tsx:186-187`).
5. **Generic icons.** Home's trade tiles use Ionicons; the design's tiles use its own line
   drawings of tradespeople, the most distinctive thing in the frame.
6. **No trust signals.** The design has "Top pro"; our provider card has none.

### 2.2 Type: emphasis, then consolidation

Sources:
- NN/g visual hierarchy, https://www.nngroup.com/articles/visual-hierarchy-ux-definition/ :
  "Use no more than 3 sizes"; body 14–16, subheader 18–22, header up to 32; "Limit how many
  elements are big to a maximum of 2."
- NN/g principles of visual design, https://www.nngroup.com/articles/principles-visual-design/ :
  "include small, medium, and large components"; don't de-emphasise by lowering text contrast.
- Material typography (Android docs), https://github.com/material-components/material-components-android/blob/master/docs/theming/Typography.md :
  emphasized styles keep the size and step the weight up; "recommended for showing selection,
  actions, headlines". https://developer.android.com/develop/ui/compose/designsystems/material3 :
  "Your product will likely not need all 15 default styles."
- Thumbprint typography, https://thumbprint.design/guidelines/typography : two weights only
  (400 and 700); titles all bold; the size-1 title "will be the largest text on the page".
- Google's M3 Expressive research, https://design.google/library/expressive-material-design-google-research :
  key elements made larger and contained were spotted "up to four times faster". Caveats from
  the same page: "not a one-size-fits-all solution"; "Prioritize functionality"; "a strong
  minority of users preferred calmer, less intense versions".

Maps to: `heading2` (24/600) and `heading4` (19/600) already exist and are barely used. No new
token.

Proposed:
- **One big thing per screen** (V9), using existing variants: the price on `ProviderCard`
  (15 → `heading6Semibold` 17), the price in `QuoteCard` (→ `heading2`), the visit's day and
  time on both job screens (→ `heading4`), the average in `RatingSummary` (→ `heading2`). At
  most two big elements per screen, per NN/g. Each one is listed in that step's plan.
- **Consolidation** (V14, from Later): 18 → 14 variants. `heading5` → `heading4` (same size,
  500 → 600, 3 uses); `heading6` → `heading6Semibold` (500 → 600, 3 uses and the header
  title); `bodyS` → `caption` (same size and weight, line height 18 → 14, 7 uses); `heading3`
  (1 use) → `heading2`. Low visible gain: it is hygiene, and each merge shifts a few pixels.
  Going further (to 3 weights, as Thumbprint) would change most screens; not proposed.

### 2.3 Surfaces and shape

Sources:
- Material colour (Android docs), https://github.com/material-components/material-components-android/blob/master/docs/theming/Color.md :
  components "use tonal surface container roles by default instead of elevation overlays";
  five surface-container tones from white to neutral 90.
- developer.android.com (URL above): "Material 3 represents elevation mainly using tonal color
  overlays".
- Material shape (Android docs), https://github.com/material-components/material-components-android/blob/master/docs/theming/Shape.md :
  scale 4 / 8 / 12 / 16 / 20 / 28 / 32 / 48 / full; shapes "direct attention, identify
  components, communicate state, and express brand".
- NN/g visual hierarchy (URL above): containers "sparingly".
- Thumbprint colour usage, https://thumbprint.design/guidelines/color/usage/background : "Use
  neutral values for pages/views"; elevation by layering backgrounds; "Avoid mixing color
  surfaces."
- Google's research (URL above): "containment" is one of the five parts of expressive design.

Maps to: `surface.background` (page), `surface.default` (card), `primary.default` /
`primary.tint` (emphasised container), `border.default`, radii 12 / 16 / 24. All exist.

Proposed: three surface levels instead of one.
- Page: `surface.background`, as now.
- Group: the white flat card, separated by tone alone, without the 64-blur shadow.
- Emphasis: one filled container per screen for the thing that matters now. V2b (the next-step
  card in the ACTION tone) and V4a (the "Up next" card) already build these; this section is
  the reason they should be the only filled cards.

**This contradicts the Figma** ("Taskers list card", node 24:3300, has the soft shadow;
`Card.tsx:19-21`), so it is your decision (V11). It is also smoothness suspect 1. White on
`surface.background` is a 1.07:1 edge, so if the shadow goes, a `border.default` hairline may
be needed; that is a phone comparison, not something I can settle from here.

### 2.4 Colour and people

Sources:
- Thumbprint avatar, https://thumbprint.design/components/avatar/v1/usage : an avatar without
  a photo gets "a background 100-level color and 600-level text color from our extended palette
  based on the ascii value of the initials".
- Thumbprint palette, https://thumbprint.design/guidelines/color/palette : blue for primary
  actions, "Overuse of this color is discouraged"; green for ratings.
- NN/g visual hierarchy (URL above): "limit your color use to 2 primary and 2 secondary
  colors"; "Do not rely only on color."
- developer.android.com (URL above): a tertiary colour is for "contrasting accents that can …
  bring enhanced attention to an element".

Maps to: `Avatar` has `subtle` (grey) and `filled` (blue). Pairs that already exist as tint
and ink: `primary.tint` + `primary.ink`, `secondary.tint` + `secondary.ink`.

Proposed (V10): avatars coloured by the person's name, so a list of providers stops being a
column of grey circles. With existing tokens that is three looks (blue tint, green tint,
grey). **More colours means new tokens: a question.** Contrast of each pair is checked in the
step's plan.

### 2.5 Trust signals and figures on the provider card

Sources:
- Thumbprint pill, https://thumbprint.design/components/pill/v2/react : "a read-only status or
  category label"; examples "Fast response", "Highly rated".
- TaskRabbit Elite, https://www.taskrabbit.com/taskrabbit-elite : one named label on search
  results, earned by a "Positive Rating of 98% and higher" and activity.
- TaskRabbit how it works, https://www.taskrabbit.com/how-it-works : "Compare Taskers by hourly
  rate, skills, and real customer reviews"; the rate shown upfront.
- Thumbprint star rating, https://thumbprint.design/components/star-rating/v2/react : stars
  with a bold review count beside them.

Maps to: `ui/StatusStamp` (`open` tone: `secondary.tint` with a dot) and `lib/dateTime`
`isOnDate` exist; `ProviderSearchResult.earliestSlot` has the data.

Proposed (V13): an "Available today" stamp on `ProviderCard` when the earliest slot is today.
It is a fact from data we already have, so nothing is invented. A "Top rated" label would need
a threshold someone has to choose: a product decision, not proposed.

### 2.6 Trade icons

The design's line drawings are the frame's most recognisable element, and the Figma server is
connected this session, so they could be exported. But the design's 12 categories are not our
trades, so only some would match. **A question**: which trades exist on live, and do you want
the design's drawings where they match? Not costed.

### 2.7 Not proposed

- Gradients, blur, illustration, a second typeface: `fixify-ui` rules them out, and Google's
  own research warns that expressive styling hurts where function matters.
- Copying the "Top pro" badge, languages or photos: no data.
- Motion as decoration. The motion work is in section 1.

## 3. Proposed steps

Ranked by visible gain per line. Estimates in prettier lines.

| Step | User can | Est. code | Tests | Type |
|---|---|---|---|---|
| V7 motion basics: tabs cross-fade; press spring to Material's fast spring; stack `slide_from_right` kept only if it wins on the phone | feel tabs change instead of cut, and buttons and cards answer the finger faster | ~15 | — | UI-only |
| V8 one press language: ripple on `Button` and pressable `Card`; `Chip`, `DayChip`, `SelectRow` from opacity to ripple | see the same response wherever they press | ~45 | — | UI-only |
| V9 one big thing per screen: price on `ProviderCard` and `QuoteCard`, visit day and time on both job screens, the average in `RatingSummary` | find the figure that matters at a glance | ~40 | — | UI-only |
| V10 avatars coloured by name (three looks from existing tokens) | tell people apart in a list | ~30 | ~15 | logic (small) |
| V11 flat cards without the blurred shadow (tone, or a hairline) — **decision: contradicts Figma** | see calmer cards, with the filled next-step and Up next cards standing out | ~10 | — | UI-only |
| V12 cards in a list don't each fade up; the list appears once — **only if readings 2–3 are bad** | scroll and open lists without cards arriving late | ~25 | — | UI-only |
| V13 "Available today" stamp on `ProviderCard` | spot who can come today | ~25 | ~15 | logic (small) |
| V14 type scale 18 → 14 variants (from Later) | (nothing new; a few lines shift by pixels) | ~60 | — | UI-only |

Not steps yet (need your answer first): `FormScrollView` top-aligned (design question);
`react-native-keyboard-controller` (library, after the demo); FlashList and the Reanimated
flags (only with a bad reading); more avatar colours (tokens); trade drawings from Figma.

Where they slot:
- **V2b** next, as planned.
- **V7** straight after V2b: 15 lines, felt on every screen.
- **V11** decided before **V4a** and **V5a/b**: the Up next card is the emphasised container,
  and skeletons copy the card surface.
- **V8** and **V9** after V4a, so the big figures and filled cards are placed with the Up next
  card on screen.
- **V12** inside V5a's plan if the readings ask for it (same files, same load states).
- **V10**, **V13** after V5; **V14** last, or back to Later.
- **V3a/b** and **V6a/b** are unaffected.

## 4. Decisions (Mahmoud, 2026-11-10)

Sections 1–3 are the research as proposed; where they differ from this list, this list wins.
The steps and their order are in `PROGRESS.md` "UI pass 2".

1. Perf readings are not a gate. V11 and V12 remove both suspects and are done
   unconditionally; V12 is built inside V5a.
2. V7: tabs fade, and `slide_from_right` on the stack; that one line is reverted if it loses
   on the phone.
3. V8: one press language (ripple), as described.
4. V11: flat cards lose the shadow and take a hairline from `border.default` and
   `borderWidth`. **A deliberate departure from Figma node 24:3300** ("Taskers list card",
   which has the soft shadow).
5. V9: the four big things (provider-card price, quote price, visit day and time, rating
   average).
6. V10: three avatar looks from existing tokens; no new tokens.
7. V13: "Available today" from `earliestSlot`; no "Top rated".
8. V14: done now, as the last UI step.
9. `FormScrollView`: short forms top-aligned; the top spacing is proposed from existing
   spacing tokens in the step's plan.
10. `react-native-keyboard-controller`: taken now. It replaces the `KeyboardAvoidingView` in
    `FormScrollView` and handles the intake chat input; screens never import it.
11. Trade drawings: cut. Only some of the 15 trades would match, and drawings mixed with
    Ionicons are worse than Ionicons alone.
12. New step V15, Lottie (`lottie-react-native`), not from this research: one `ui/Animation`
    wrapper that shows a static frame under reduce motion; two uses only, the AI analysing
    state (loops while pending) and booking sent (plays once); the two JSON files are supplied
    by Mahmoud in `assets/animations/`. Both libraries are installed in one step, so there is
    one native rebuild.

Cut for good: FlashList, FlatList tuning props and the Reanimated static flags (1.4);
predictive back (1.1); a "Top rated" label (2.5); more avatar colours (2.4); trade drawings
(2.6).
