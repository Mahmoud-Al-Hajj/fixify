# Fixify design system: what exists

A map of the design sources, tokens, primitives and layouts as of C2-1 (2026-11-06). The code
is the truth: check `src/theme/theme.ts` and the primitive's file when a detail matters.

## Contents

1. Design sources
2. Tokens by role
3. Primitives (`src/components/ui/`)
4. Shared compositions
5. Standard layouts
6. Copy
7. Known drift, kept on purpose

## 1. Design sources

Figma file `Lh6ZmllxF1t4Sxi8aC1Prm` (the API is rate-limited at times; then use the PNGs in
`../fixify-design/`, and mark values read from them as estimates).

| Frame | Node | Shows | Built as |
|---|---|---|---|
| Signup + Onboarding.png | 23:641 | welcome, onboarding steps, login, signup | `(onboarding)`, `login*`, `signup*`; the token source |
| Home (1).png | 32:5579 | blue header band with location and search field, the "Upcoming Task" card (`screens/shared/jobs/UpNextCard`, filled blue when the job waits on the user; also the provider home's visit today, H2) when a job is up next, then the banner, which since UI pass 3 H1 speaks for the AI and opens the intake ("Fixify AI", "Not sure who to call?"), 3-column trade tiles, pill tab bar | `CustomerHomeScreen`, `HeroHeader`, `UpNextCard`, `Banner`, `PillTabBar` |
| Tasker list.png | 24:3300 | provider cards on a gray page | `ProviderListScreen`, `ProviderCard` |
| Tasker's Profile.png | 24:6002 | profile header card with stats, ratings, reviews, fixed Book bar | `ProviderProfileScreen`, `ProviderAccountScreen` (borrowed), `ProfileHeader`, `Stars`, `Rating` |
| Sample Booking Process.png | 26:9583 | booking summary, confirmation | `BookingScreen` (summary/confirmation cut to Later, U3) |
| Scheduled appointments with tasker.png | — | My Tasks list (status-banded cards, empty state with icon + "Schedule a Task"), Task Info detail | `JobsScreen`, `JobCard`, `JobScreen` |
| Final payment.png | — | invoice, leave a review, thank-you card | review is C1-9; invoice/payment out of scope |

Out of scope in these frames, never built: chat tabs, voice notes, reschedule sheet, card
payment, promo codes, tax lines, "Find another Tasker".

The design's visual language, in one paragraph: a light gray page, white rounded cards without
borders, one strong blue (`primary`) for headers, key figures and primary buttons, green
(`secondary`) for active/positive status, small gray icons before metadata, initials or photos
beside every person, and generous `lg` padding.

## 2. Tokens by role

Colors (`theme.colors`, typed as `ColorPath` like `'text.heading'`):

| Role | Token |
|---|---|
| Page behind cards | `surface.background` |
| Card, header, sheet | `surface.default` |
| Neutral fill (ended status band, chips) | `surface.subtle` |
| Brand: primary buttons, key figures, links | `primary.default` |
| Light primary fill (completed band, icon badges) | `primary.tint` (#E8F5FC) |
| Header band | `primary.deep`; dark brand text `primary.ink` (the AI's name on its messages) |
| Active / positive | `secondary.default`, `secondary.dark` |
| Light active fill (active status band) | `secondary.tint` (#F5FCE8) |
| Titles and values | `text.heading` (`text.primary` is pure black, rarely right) |
| Screen titles on gray | `text.secondary` |
| Labels, metadata | `textMuted.default` / `textMuted.subtle` / `textMuted.faint` |
| Disabled | `textMuted.disabled` |
| Lines | `border.default` |
| Errors | `status.error`; success `status.success` |
| Behind a sheet | `surface.scrim` (32% black) |
| Behind white text over a photo | `surface.overlay` (55% black: 4.7:1 even over white; BA1) |

The two tints were sampled from the design PNG (L2, 2026-11-06). There are no warning/info
colors and no gradients; needing one means stopping to ask.

Fonts: Inter in four weights, one family per weight (`theme.fontFamilies`, loaded by
`FontStore` before anything renders). `Typography` resolves the family from the variant; never
set `fontWeight` on text, or Android draws a fake bold. Anything outside `Typography` that
styles text (header titles, inputs) uses `resolveFontFamily(variant)`.

Type (`Typography variant=`, size/weight/line height; the 10-variant scale approved 2026-11-11,
steps of 24, 19, 17, 15 and 13, a departure from node 23:641): `display` 30/800/36 (the Account
name), `headline` 24/600/30 (screen titles, the one big figure), `title` 19/600/24 (profile
names, big figures in a card), `titleSmall` 17/600/22 (section titles, header titles,
prices), `label` 15/600/20 (card titles, names, emphasised body, button labels), `body` 15/400/22
(body, inputs), `labelSmall` 13/500/18 (status labels, stat labels, field labels, action
lines), `bodySmall` 13/400/18 (detail rows, metadata, small errors, dates), `overline`
13/700/18 shown in capitals with `letterSpacings.overline` 1 (section labels over a
`ListGroup`; write the copy in sentence case), `badge` 11/400/16 (the tab bar's count only;
`badge.count` is 16 high). `display` and `headline` are tightened by `letterSpacings` −0.6 and
−0.5 (Inter's dynamic metrics at 30 and 24). `headline`, `title` and `titleSmall` set figures
tabular (`theme.tabularVariants`), so prices and times keep their width.

Spacing `xs 4, sm 8, md 16, lg 24, xl 32`. Radii `sm 8, md 12, lg 16, xl 24, full`.
Icons `sm 16, md 20, lg 24, xl 32`. Avatars `sm 30, md 40, xlm 56, lg 80`. `listRowMinHeight` 56. `mapPinDot` 8 (the map picker's point under the pin, M1b). `mapPreviewHeight` 140 (the still map: the booking's, M2, and the provider's, M3). `touchTarget` 44 (every touchable's floor), `opacity` `disabled` 0.5 / `pressed` 0.8, `borderWidth` 1. `tabIndicator` 64×32, `tabUnderline` 2, `badge.count` 16. No shadow
tokens: flat cards, `ProfileHeader` and `ListGroup` take a `border.default` hairline (`StyleSheet.hairlineWidth`) instead.

## 3. Primitives (`src/components/ui/`)

Screens import UI only from here. Primitives take no `style` prop.

| Primitive | Props | Use for |
|---|---|---|
| `Screen` | `edges?`, `background?: ColorPath` | Every screen's root; tab screens use edges `['top','right','left']`, pushed screens `['right','bottom','left']` |
| `Page` | `refreshing?`, `onRefresh?` | A screen's scrolling body inside `Screen`: padding and gap `lg`; with `onRefresh`, pull-to-refresh in `primary.default`. `FlatList` screens and centred forms keep their own layout |
| `Footer` | `children` | A screen's main action fixed below its `Page`: white with a `border.default` hairline on top, padding the bottom inset itself, so its `Screen` leaves out `'bottom'` while it shows; an error `Notice` goes above the button |
| `Typography` | `variant`, `color?`, `align?`, `numberOfLines?`, `maxFontSizeMultiplier?` | All text. `maxFontSizeMultiplier` only for `Avatar`'s initials (1.3, a fixed circle, UP2); no other text is capped |
| `Button` | `label`, `onPress`, `variant?` (`primary`, `secondary`, `outline`, `outlinePrimary`, `destructive`, `ghost`), `size?`, `leftIcon?`, `disabled?`, `loading?`, `fullWidth?`, `accessibilityLabel?` | Main and secondary actions; the label in `label` (15/600), as M3's Label Large, a departure from node 23:641's 17/500 (approved 2026-11-12) |
| `Link` | `label`, `onPress`, `variant?` (`default`, `muted`, `destructive`), `disabled?` | Inline, minor or destructive actions; `label` (15/600) so a link reads as an action, `primary.default` by default (a departure from node 23:641's 17/500, approved 2026-11-11) |
| `Card` | `variant?` (`default` bordered, `tile`, `flat`, `filled`), `onPress?` + `accessibilityLabel` | Grouping; `flat` (white, hairline edge, no shadow) on gray pages; `filled` (solid `primary.default`, text in `text.inverse`) for the one thing on a screen that waits on the user |
| `StatusBand` | `label`, `color`, `background` | A tinted status strip at the top of a card; both colors from `lib/jobStatus.ts` |
| `StatusSteps` | `steps`, `current` | Where a process stands, as a horizontal stepper: `iconSizes.lg` dots joined by `progressHeight` lines, labels centred under them (H3); behind it a `primary.default` dot with a check and a muted label, the current one a `primary.default` dot with an inner dot and a `primary.default` label, ahead an empty `border.default` ring and a faint label; one screen-reader stop ("Step 2 of 4, Booked"). Under the `StatusBand` on both job screens (`lib/jobStatus` `JOB_STEPS`, `jobStep`); none for a rejected or cancelled job |
| `IconBadge` | `name`, `tone` (`primary`, `secondary`), `dot?` | An icon in a tinted circle: a card's mark (a job's trade icon, a notification's event from `lib/jobEvents` `eventMark`, green for a step forward); `dot` puts a white-ringed `status.success` dot on its corner for something unread (N2) |
| `SuccessMark` | `announcement` | A confirmed success, only after the server answered: an 80 `secondary.tint` circle springs in, its `xl` check follows, a ring spreads once (`lib/motion` `SUCCESS_*`); announced to TalkBack; still with reduce motion. On "Request sent" (5a) and "Thanks for your review" with the sent `Stars` (5b), inline; in a success `Sheet` for a quote accepted ("You're booked", "New price agreed", 5c) and a job completed ("Job complete", the cash to collect, 5d) |
| `Icon` | `name: IconName`, `size?`, `color?` | Decorative glyphs (Ionicons); add a name to the union when needed |
| `Banner` | `text`, `image`, `label?` (`text`, `icon`), `supporting?`, `onPress?` with `accessibilityLabel` and `action?` | The white card with copy beside a photo (node 32:5579): the label, the text in `titleSmall` with its supporting line, then (pressable) the `action` and a chevron; it ripples. The photo keeps a fixed `banner.height` at the card's foot, so wrapping copy can't widen it (H3). Home's AI entry ("Ask Fixify AI") |
| `Avatar` | `name`, `size`, `variant?` (`subtle`: coloured by the name through `lib/avatarTone`, `primary.ink` on `primary.tint`, `secondary.ink` on `secondary.tint` or `textMuted.default` on `surface.subtle`; `filled` blue with white initials) | Initials beside a person's name |
| `StatusStamp` | `label` | A saved open status in a tinted pill: `secondary.tint` + dot. Used for "Available today" on `ProviderCard`'s rating row |
| `SwitchRow` | `label`, `supporting?`, `value`, `disabled?`, `onValueChange` | An on/off setting as one row of a `ListGroup`; the whole row is the switch. `value` is the saved value: never optimistic, disabled while saving |
| `ListGroup` | `children` (ListRows) | Related rows in one white group: hairline edge, `radii.lg`, no shadow, dividers inset to the text. Use instead of a card per row |
| `ListRow` | `title`, `supporting?`, `leadingIcon`, `actionLabel?`, `tone?` (`default`, `destructive`), `onPress?` + `accessibilityLabel` | One row of a `ListGroup`, ≥56 tall; a pressable row ripples (`surface.subtle`) |
| `ProfileHeader` | `name`, `subtitle`, `stats: {value,label,icon?}[]` | A person's summary card with figures |
| `HeroHeader` | `location`, `title`, `fieldIcon`, `fieldPlaceholder`, `onFieldPress`, … | Customer Home's blue band only (its props are Home-specific); its field opens the trade search (H2) |
| `SearchField` | `value`, `onChangeText`, `placeholder`, `accessibilityLabel`, `onClear` | The field at the top of a search screen: the hero field's pill taking text, a search glyph, focused on open, a "Clear search" button once there is text; brand-blue edge while focused (H2) |
| `HeaderBand` | `title`, `subtitle?`, `bell?` | The blue band on any other main screen (My jobs, provider home): a title (announced as a heading, UP1), an optional subtitle and the notifications bell. Figures go elsewhere (the Jobs counts are on `SegmentTabs`); the provider's subtitle is one line of today's work ("Today: 2 visits · 1 request to answer", `lib/providerText` `todaySummary`). Runs under the status bar: leave out the `top` edge and set light status bar icons on focus |
| `MetaRow` | `icon`, `text`, `color?` (`muted` default, `urgent` = `status.error`) | A small icon before a caption: date, time, next slot; `urgent` for a job that can't wait |
| `Rating` / `Stars` | `average`, `count` / `value`, `size` | Ratings |
| `RatingSummary` | `average`, `count` | A provider's overall rating ("Customer Ratings", node 24:6002): the average in `headline` (one big figure per screen, V9a: also the job's price on `QuoteCard`, in `headline` under an `overline` label ("Quote", "New price", "Agreed price") as the card's focal point (1b, approved 2026-11-11), and on the provider's Price section, and `ProviderCard`'s price in `titleSmall`), `lg` stars and "Based on N ratings" beside it; one screen-reader stop. Only when there is a rating |
| `IconButton` | `icon`, `accessibilityLabel`, `onPress`, `loading?`, `disabled?` | A round white button with one `lg` icon in `primary.default`, `touchTarget` square, edged in `textMuted.faint` (the outline `Button`'s 3:1 edge), the `RIPPLE_ON_LIGHT` ripple; a spinner while `loading`. Floats over content: the map picker's "Use my location" (M1c) |
| `MapView` | `initialCenter`, `initialZoom`, `focus?` (`lib/geo` `MapFocus`: a new `seq` eases the camera there, `MAP_FOCUS_DURATION`), `interactive?`, `onMoveStart?`, `onMoveEnd?`, `onLoad?`, `onLoadFail?`, `accessibilityLabel` (null hides it from screen readers) | The one MapLibre wrapper (M1a). `interactive={false}` (M2) is a still picture in a TextureView, so rounded corners clip it: `screens/customer/booking/BookingPinPreview`, a flat `Card` with the no-pin row or a `mapPreviewHeight` map under the same `MapPin`, one label for the card: OpenFreeMap's style, held to `lib/geo` `LEBANON_BOUNDS`, zoom 7–19, north up and flat, MapLibre's own ornaments off (every map shows `MAP_ATTRIBUTION` on a `MapLabel`). A new `key` loads it again. `onMoveStart(byUser)` tells a drag from the camera setting itself. Used by `MapPickerScreen`, with `screens/shared/map/MapPin` (the pin rising `spacing.sm` while the map moves, `lib/motion` `PIN_LIFT_SPRING`, over a `mapPinDot` dot), the hint `MapLabel` until the first drag (`HINT_EXIT`) and the pressable credit at the bottom left, clear of the locate button. The still map is `screens/shared/map/PinMap` (M3): `mapPreviewHeight`, the same `MapPin`, the credit at the bottom left, pressable as a whole when given `press` (the provider's directions) |
| `MapLabel` | `text`, `onPress?`, `accessibilityLabel?` | A small white pill over a map (M3, approved 2026-11-15): `bodySmall` in `text.primary`, `radii.full`, a hairline `border.default` edge, as a flat `Card`. Pressable only with `onPress` (role link, `RIPPLE_ON_LIGHT`, `hitSlop` up to `touchTarget`). The picker's hint and OpenFreeMap's full credit on every map |
| `LoadState` | `children` | Centres a `Spinner`, `ErrorState` or `EmptyState` in the space the screen has left |
| `Section` | `title`, `children`, `variant?` (`plain`, `card`), `titleVariant?` (`default`, `overline`) | A title over its content, `titleSmall` (node 24:6002's section title) or an `overline` over a list; `card` puts the content in a flat `Card`. The title is announced as a heading (UP1) |
| `ListSectionHeader` | `title` | A `SectionList`'s group heading: an `overline` on the page background (opaque, so it can stick), padding `md` above and `sm` below, announced as a heading. The notification feed's days ("Today", "Yesterday", `lib/dateTime` `dayHeading`; N2) |
| `Chip` | `label`, `selected`, `onPress`, `selection?` | Filters, single/multi choice; a chosen `multiple` chip shows a `checkmark`, as M3's filter chip, so selected isn't told by colour alone. `selection="action"`: a suggestion that does something (M3's suggestion chip), read as a button, never checked (the intake's opening lines) |
| `ChipRow` | `accessibilityLabel`, `selection?` | A wrapping set of chips, gap `sm`, named for screen readers; `single` reads as a radio group. Every chip set goes in one |
| `DayChip` | `weekday`, `day`, `selected`, `onPress`, `accessibilityLabel` | One day in a row of days, weekday (`labelSmall`) over date (`titleSmall`), `radii.md`; chosen, filled like a chosen `Chip`. Used by `screens/shared/scheduling/SlotPicker` `SlotDayPicker`: the days with times in a horizontal row, then the chosen day's time `Chip`s |
| `SelectRow` | `label`, `selected`, `onPress` | One option in a list |
| `PhotoCompare` | `before`, `after` (`PhotoSource`), `accessibilityLabel` | A job's before and after photos over each other in a `photoCompare.aspectRatio` (4:3) frame, `radii.sm`: before left of a `photoCompare.divider` (2) white line with a `touchTarget` white handle (`swap-horizontal`), after right of it; "Before" and "After" in `labelSmall` `text.inverse` on `surface.overlay` pills. A sideways drag moves the divider (a vertical one scrolls the page); on appearing it eases to 35% and back once (`lib/motion` `COMPARE_HINT`, skipped with reduce motion); TalkBack reads a slider ("50% before, 50% after"), a swipe moves it 10%. In `screens/shared/jobs/JobPhotoGroups` above the grids, from `JobPhotosStore.comparePair` (BA1) |
| `Sheet` | `visible`, `onClose`, `title`, `children`, `variant?` (`default`, `success`: a `SuccessMark` over the title in `title`, centred), `closeLabel?` (a full-width button that slides it out), `scrollable?` (the content scrolls under the title, capped at the window under the status bar; the sheet then drags by its handle and title only), `footer?` (kept under the content, outside the scroll: the sheet's action) | A modal bottom sheet over a `surface.scrim` scrim, with a `sheetHandle` (32×4): a few actions in thumb reach (the provider's photo source). The scrim, back and a drag down (past 30%, or a flick) slide it out on `SHEET_CLOSE`, the scrim fading with the drag; a choice that closes it from the store closes it at once; its open state lives in a store. Confirmations stay Android's dialog (`lib/confirm`) |
| `TextInput` | `value`, `onChangeText`, `label?`, `error?`, `helperText?`, `maxLength?`, … | Form fields, inside `FormScrollView`. A limited field stops at `maxLength` and shows "n/limit" in `helperText` near it (the booking's directions, from 250 of 300); the store's length error stays the backstop. A field's `error` is part of its spoken label ("Email, Enter your email."), so TalkBack reads it on focus (UP1) |
| `FormScrollView` | `children` | Any screen with inputs (owns the keyboard) |
| `EmptyState` | `message`, `icon?`, `action?` (`label`, `onPress`) | A load that returned nothing; give it an icon on a main list. `action` is a full-width primary `Button` for the one next step, only when the screen doesn't already show it |
| `ErrorState` | `message`, `onRetry`, `retrying?` | A failed load |
| `Spinner` | `accessibilityLabel`, `size?` | Loading, wherever no skeleton stands in; `small` beside a line of text (a `ChatBubble` author's while `pending`) |
| `Skeleton` | `shape` `line` (`variant`, `width`: `full`, `long`, `short`), `circle` (`size`, an avatar size), `chip` (`width`: `short`, `long` a `Chip`'s pill, `day` a `DayChip`'s square; `touchTarget` high) , `bubble` (`width`, `side`: a `ChatBubble` of two body lines) or `photo` (the full width at `photoCompare.aspectRatio`, `radii.md`: over a photo while it loads, the share card's) | A `surface.subtle` stand-in for content still loading, pulsing (`lib/motion` `SKELETON_PULSE`; still under reduce motion), silent to a screen reader. A list's first load is `screens/shared/pieces/ListSkeleton` (`accessibilityLabel`): three flat cards of a circle and three lines in the list's padding, on both roles' jobs, the provider list, notifications and the provider's reviews (V5a). A line takes `align?` (`left`, `center`). A job's or a profile's first load is `screens/shared/pieces/DetailSkeleton` (`accessibilityLabel`, `lead`: `profile` a centred circle and two lines, `summary` a small circle, a name and three lines; then two titled cards), on both job screens and the provider profile; those screens set `Screen` `entering="none"`, so the content that replaces the skeleton appears in place and only what mounts later fades up (V5b). A chip set's first load is `screens/shared/pieces/ChipsSkeleton` (`accessibilityLabel`, `days?`): five pills of mixed widths, with `days` a row of five day squares above, on the trade chips (signup, the provider's trades, the diagnosis) and the slot pickers (4a). Screen-specific ones live with their screen: Home's trade tiles, `DistrictList`'s rows, the intake's bubbles from the bottom; the provider's Account uses `DetailSkeleton` (4b). Spinners remain only where an action is under way, not first content |
| `Notice` | `message` | A red alert box, read out as an alert: every action error and failed load or refetch (P1). An error about one field is `bodySmall` in `status.error` (as `TextInput`'s own `error`), never a `Notice` |
| `ChatBubble`, `ChatComposer` | — | The intake chat only. `ChatBubble` `author?` (`name`, `icon`) names the other side above its message (the AI's "Fixify AI" with `sparkles`); `pending` adds a small spinner after the name and `time` may be left out (the AI's reply on its way). `ChatComposer` `inputRef?` lets the screen put the cursor in it (an opening line, "Add more detail"); `photoHint?` says why the photo buttons are off (a limit reached) |
| `SegmentTabs` | `tabs` (`key`, `label`, `accessibilityLabel`), `selectedKey`, `onSelect` | Views of one list, as the "Current / Past" tabs in "Scheduled appointments with tasker.png" and Material 3's secondary tabs: equal widths over a `border.default` hairline, the chosen label in `primary.default` with a `tabUnderline` bar, the rest `textMuted.default`. Not for navigation between screens |
| `PillTabBar` | `items` (`icon`, `label`, `focused`, `badge?`, …) | Both roles' bottom tabs (through `screens/shared/navigation/RoleTabBar`), as Material's navigation bar ("C · Now"): white bar, hairline above, icon over label; the chosen tab in `primary.default` with a `tabIndicator` 64×32 `primary.tint` pill that grows in (`lib/motion` `TAB_INDICATOR`), the rest `textMuted.default`; an item's `badge` count is a `status.error` pill (`badge.count` 16, the `badge` variant in `text.inverse`, "99+") on the icon's corner, which `RoleTabBar` feeds from `JobsStore.yourTurnCount` on the jobs tab while another tab is open |
| `Logo`, `ProgressSteps` | — | Onboarding/auth |

Motion (`lib/motion.ts`, reanimated): a `Card` fades up into place when it first appears, except a
list's cards (`entering="none"`: `JobCard`, `ProviderCard`, `ReviewCard`, the skeleton's), which
appear with their list (V12),
and pressable `Card`s and every `Button` sink to `PRESS_SCALE` on a spring under the finger
(`PRESS_SPRING`, Material's fast spatial spring). One press language: every pressed surface
ripples (`ui/ripple.ts`: `RIPPLE_ON_LIGHT` `surface.subtle` on white, `RIPPLE_ON_BRAND`
`primary.deep` on a blue fill, `RIPPLE_ON_TINT` `primary.tint` on a see-through button,
`RIPPLE_ON_SUBTLE` `border.default` on the secondary button; a rounded surface sets
`overflow: 'hidden'`); only text and icon targets (`Link`, the bell, stars) dim to
`opacity.pressed`. Pushed screens slide in from the right
(`STACK_ANIMATION`, set in `pushedScreenOptions`, the auth forms and onboarding) and tabs
cross-fade (`TAB_ANIMATION`); a layout never names an animation itself.
An `IconBadge` with `popIn` pops into place, only for a success the server has confirmed.
Use those primitives and you get the motion; don't animate in a screen. Shared values are
read and written with `.get()` / `.set()`, never `.value`, which the React Compiler lint
rejects.

Known gaps (each would be a planned primitive change, not a screen hack): no bottom sheet.

## 4. Shared compositions

`src/screens/shared/jobs/JobCard.tsx` (`job`, `role`, `onPress?`) for any job list, either side. A
job that waits on the reader ends with its next move (`lib/jobStatus` `yourTurnAction`:
"Review the quote of $40.00", "Send a quote") in `labelSmall` `primary.default` with a chevron.
`src/screens/shared/jobs/JobTabs.tsx` (`toDoLabel`) for the To do or Requests / Booked / Past tabs
over a job list, bound to `JobsStore.selectedGroup`.
`src/screens/shared/jobs/JobList.tsx` (`role`, `toDoLabel`, `emptyMessages`, `onOpenJob`, `onRefresh`,
`children` above the error notice) for those tabs and the list of `JobCard`s.
`src/screens/shared/jobs/NextStepCard.tsx` (`text`, `tone?`, `children?`): the line under a job's
status on both sides (where it stands, what happens next), a flat card in a polite live region
keyed by its text, with an optional action under it. `tone="action"` fills it in brand blue
while the job waits on the reader (the provider's "New request" and "Quote declined").
`src/screens/shared/pieces/CallButton.tsx` (`name`, `onPress`, `error`): the outlined Call button and
its error `Notice`, on the customer's job and a provider's profile.
`src/screens/shared/pieces/DetailRow.tsx` (`label`, `value`): a muted label left, its value right, as
in Task Info. `src/screens/shared/jobs/VisitRows.tsx` (`visits`, `next`): the visits on both job
screens; `next` (the store's `nextVisit`, the first open visit of a booked or under-way job)
leads with its day in `title`, the time range under it in `label` and its status on
the right, and the other visits are `DetailRow`s under it (V9b; not in the design frame).
`src/screens/customer/jobs/QuoteCard.tsx` for every price state of a job. Status
wording and color come only from `src/lib/jobStatus.ts`; AI confidence words from
`lib/confidence.ts`; prices only through `formatPrice`; times only through `lib/dateTime`
formatters.

`ProviderJobScreen` shows the "titled card" pattern: a `Section` title over a flat
card, one per topic (Where, The problem, AI diagnosis, Visits), with a `ProfileHeader` for the
person and the time as the first thing on screen. Its Price card leads with the figure as
`QuoteCard` does: an `overline` label over the price in `headline` `primary.default` (1c,
approved 2026-11-11).

## 5. Standard layouts

**Main list screen** (`JobsScreen`, `ProviderHomeScreen`): `Screen` without the `top` edge on
`surface.background` → `HeaderBand` (title; the provider's also has a subtitle and the bell) →
one of: `ErrorState` (no data yet), `Spinner`, or `JobList`: a header fixed above the list (padding `lg`
on the top and sides, `gap: sm`: a `Notice` when a refetch failed, then `JobTabs`) and a
`FlatList` of `JobsStore.selectedJobs` with `contentContainerStyle` padding `lg`, `gap: sm`,
`refreshing`/`onRefresh`, and a per-tab `EmptyState` with an icon. The provider's header also
holds the paused notice. With no jobs at all, both roles show `JobsEmpty` instead: a
whole-screen `EmptyState`, still pulled to refresh, under the provider's notices. Data loads and the status bar turns light in `useFocusEffect`; the cleanup turns it
dark again.

**Pushed detail screen** (`JobScreen`, `ProviderProfileScreen`): native header with a title
(set in the group `_layout.tsx`), `Screen` edges `['right','bottom','left']` on
`surface.background`, a `ScrollView` with `RefreshControl`, content padding `lg`, sections
`gap: lg`, each a `Section` (`gap: sm`, `titleSmall` title). A fixed footer
(`paddingHorizontal: lg`, `paddingVertical: md`) holds the main action when there is one.

**Account / hub screen** (customer `AccountScreen`, direction "C · Personal hub"): no band,
`Screen` with the `top` edge on `surface.background`, the status bar left dark. A header row
(a muted `labelSmall` label over the name in `display`, a filled `xlm` `Avatar` on the right),
then sections of an `overline` label over one `ListGroup`; a destructive action (Log out) in
a group of its own, behind `lib/confirm`. Settings-like rows are `ListRow`s, never a card each.

**Form screen** (`BookingScreen`, signup): `FormScrollView`, `TextInput`s with `error`, a
full-width primary `Button` at the end; validation state in the form store.

## 6. Copy

Short, plain, second person, sentence case, no exclamation marks except a celebratory
confirmation. Say what happened and what to do next ("This time was just taken. Cancel this
request and book another time."). UI says **trade**, code says category. Never "Tasker"; the
app says provider (and "Task" only appears in the design PNGs).

## 7. Known drift, kept on purpose

Don't "fix" these without asking. From `PROGRESS.md` ("Drift kept on purpose"): review cards
use radius 16; the Home banner photo stays inside its card and the banner is the AI's entry (H1); the profile header shows district ·
experience, not the searched trade. The status band is a rounded strip inside the card's
padding, not edge to edge (C1-7b-1); since L2 it is tinted per status as in the design. The
ended (gray) band uses `surface.subtle`, a shade lighter than the PNG's #DBDFE1, because that
value is the border token.
