# Fixify live demo flow (about 20 minutes, one phone, scrcpy)

Written 2026-11-29 from a read-only pass over `fixify` (client) and `../fixify-server`. Not committed.
Client paths are under `src/`, server paths under `../fixify-server/src/`.

**C** = customer **Nour Haddad**. **P** = provider **Karim Mansour** (electrician).
Both run on the same Galaxy A57, mirrored to the laptop with scrcpy. To switch roles you log out and log in.

> **Unverified (no live DB access this session).** These come from memory notes, not from live `fixify`:
> - the two accounts exist and are still empty
> - Karim's settings: Beirut, from $25.00, Mon–Fri 08–17, Sat 09–13, accepting
> - the other Beirut electricians and their ratings
>
> Confirm them in the setup check (§1.3).

---

## 0. The story in one table

Ten blocks (0–9) and 6 role switches. Each switch lands on a screen that refetches on focus, with a cue already waiting there.

| Block | Role | ~min | Story beat | Cue waiting after the switch |
|---|---|---|---|---|
| 0 | C | 0.5 | Nour is new: empty Home, empty Jobs, empty feed | — |
| 1 | C | 6 | Her socket is scorched → AI diagnosis → finds Karim → books with a map pin | — |
| 2 | P | 4 | Karim gets a ready brief → fixes the parts list → quotes | "To do 1", blue **New request** chip, bell dot |
| 3 | C | 3 | Nour sees the quote → accepts → calendar → moves the visit instead of cancelling | Jobs badge **1**, blue **Needs you · Review the quote of $X** |
| 4 | P | 3 | Karim accepts the new time → starts → before photo → books a follow-up → revises the price | **Needs you · Review the new time** |
| 5 | C | 1.5 | Nour reads why the price changed → accepts | Jobs badge **1**, blue **Needs you · Review the new price**, chip **New price to review** |
| 6 | P | 2 | Karim starts the follow-up → after photo → complete → paid | bell dot (Price accepted) |
| 7 | C | 1.5 | Nour sees the job record, before/after → reviews → Karim's profile now rated | bell dot, band **Completed** |

The full script with ~23 min of material is §2. The cut list in §4 brings it to 20 min.

---

## 1. Pre-demo setup checklist

### 1.1 Pick the demo slot (hard constraint)
- Slots start at least **2 h from now**, on a 30-minute grid, within 7 days, inside working hours (`libraries/slot-rules.ts:99-131`).
- **Start** is refused more than **24 h** before the visit (`libraries/visit-rules.ts:142-155`, `constants/booking.ts:36`).
- So every visit you book has to be startable during the demo.

**Best: a weekday, with the live demo starting between 08:00 and ~12:30.**
- The first slot (≥ 2 h out) is then **today**.
- That keeps Karim's header "Today: 1 visit" and his Up-next card (shown only for a visit today: `screens/provider/ProviderHomeScreen.tsx:153,205-207`, `stores/JobsStore.ts:153-178`).
- It also skips the "Start this job now?" off-day confirm (`screens/provider/JobFooterAction.tsx:26-39`).

**Acceptable: a weekday afternoon.**
- The visit lands tomorrow morning (< 24 h, so Start works).
- But Karim's Up-next card and "Today" header won't show. The cue becomes the badge and the blue line on the job card.
- Start asks "Start this job now?" (one extra tap).

**No-go:**
- **Sunday.** Karim doesn't work.
- **Saturday after ~11:00.** Saturday's hours end at 13:00, the next slot is Monday, more than 24 h away, so Start is refused.
- **Friday after ~15:00.** The next slot is Saturday 09:00. That works only if the demo runs before Saturday 09:00 + 24 h, which it does, but the provider header shows nothing "today".

### 1.2 Server and network
- [ ] On the laptop, open `https://fixify-api.duckdns.org/health` and expect `{"status":"ok"}`-style JSON (`app.ts` mounts `/health`).
  - **Don't restart the server after the AI warm-up (§1.5).** A restart empties the diagnosis cache and marks running analyses failed (`server.ts:17`).
- [ ] The phone is on reliable Wi-Fi, with mobile data on as a backup.
  - A dead network shows errors only after the client's **15 s timeout** (`lib/apiClient.ts:12`).
- [ ] **Login budget.** All `/auth/*` requests share 20 per 15 min per IP (`middlewares/rate-limit.ts:14`).
  - The demo uses 7 logins: the first one plus 6 switches. The warm-up adds 1.
  - Don't practise logins in the 15 minutes before going on.

### 1.3 Accounts (read-only check, the day before)
Log in on the phone as each account (browse only):

| Role | Name | Email | Password |
|---|---|---|---|
| Customer | Nour Haddad | `nour@demo.fixify` | `Demo1234!` |
| Provider | Karim Mansour | `karim.mansour@demo.fixify` | `Demo1234!` |

- [ ] **Nour:**
  - Jobs shows "No jobs yet. Jobs you book will show here." (`screens/customer/JobsScreen.tsx:68-73`).
  - The bell has no dot.
  - Account → **Search district** = **Beirut**. If not, choose it. This is stored on the phone per account and survives logout (`stores/DistrictStore.ts:9-15,114-129`); it is not a DB write.
- [ ] **Karim:**
  - Jobs shows "No jobs yet. Customers who book you will show up here." (`ProviderHomeScreen.tsx:123-126,184-193`).
  - Account shows **Accepting new jobs** on, district Beirut, hours "Mon–Fri, 8:00–17:00" or "Different hours by day", and Electrician "from $25.00" (`screens/provider/ProviderAccountScreen.tsx:53-112,158-173`).
  - Reviews says "No reviews yet. Customers can review a job once you complete it." (`screens/provider/ReviewsScreen.tsx:70-74`).
- [ ] Log out of Karim and leave the phone **signed in as Nour, on Home**.

### 1.4 Phone and scrcpy
- [ ] **Build:** the release/preview APK (no dev menu, no LogBox).
  - Per memory, the defense needs one more build after the missed-visit work (M1/M2). Confirm the installed build is current.
- [ ] **scrcpy:** run `scrcpy -w` (stay awake).
  - Type and paste from the laptop keyboard: scrcpy forwards keys and syncs the clipboard with Ctrl+V. This avoids the phone keyboard's personal suggestions.
- [ ] **Do Not Disturb on** (personal notifications would mirror), battery > 60 %, a long screen timeout.
  - The font scale stays at its usual 1.1.
- [ ] **Gallery: make the demo photos the newest items.** The system picker opens on recent photos (`lib/photos.ts:31-38`):
  - `socket-wide.jpg`: the wall socket and its surroundings
  - `socket-close.jpg`: a close-up of the scorch marks
  - `before.jpg` and `after.jpg`: Karim's job photos (old socket open, new socket fitted)
- [ ] **Problem text** (keep it in the laptop clipboard):
  > `The wall socket in my kitchen has black scorch marks and smells like burning plastic when the kettle is plugged in. Sometimes the breaker trips.`
- [ ] **Camera and location are not used.**
  - Photos come from the library.
  - The map pin is dragged by hand. Don't tap the locate button: if location permission was never asked, Android's prompt would appear (`screens/customer/MapPickerScreen.tsx:82-89`, `lib/location.ts:25-37`).
- [ ] **Have open on the laptop:** the slides, and the backup recording paused at its AI segment, if one exists (memory says the backup recording uses Rana and Elie; not verified).

### 1.5 AI warm-up (T−60 min; one real Gemini call, run by you)
The server caches finished diagnoses **in memory for 24 h**. The cache key is the prompt version, the model and the exact content (text in order plus photo bytes), **not the user** (`libraries/ai/diagnosis-cache.ts:10-17`). An identical second run then returns without calling Gemini.

1. On the phone: log out of Nour, then log in as **Rana** (`rana@demo.fixify` / `Demo1234!`, seed: `scripts/seed-demo.sql:4`).
2. Tap Home → **Ask Fixify AI** → paste the exact text → gallery → pick `socket-wide.jpg` and `socket-close.jpg` (same order) → **Send** → **Get diagnosis**.
3. Wait for the diagnosis.
   - Note the trade (expected: Electrician) and the title, so you know what the jury will see.
   - **Don't book.**
4. Log out (this also deletes the stored session from the phone, `stores/IntakeStore.ts:613-617`). Log in as Nour.

**Unverified:** whether the device produces identical photo bytes every time it compresses a photo (`lib/photos.ts:49-67`). Check this in rehearsal: a second identical run on another account should return in about 2–4 s, one poll tick.

### 1.6 Starting position
- Phone: signed in as **Nour**, on **Home**. scrcpy is mirroring and DND is on.
- Laptop: the clipboard holds the problem text.

---

## 2. The demo script

The time column is the target in seconds. ✂ marks a step in the cut list (§4).

### Role switch procedure (≈ 30 s, used 6 times)

| Step | Action |
|---|---|
| 1 | **Account** tab → **Log out** (`screens/shared/AccountRows.tsx:39`) → confirm **Log out** (`screens/shared/confirmLogout.ts:6-13`) |
| 2 | The root guard shows the login screen by itself (`app/_layout.tsx:66-71`) |
| 3 | Tap the **Log in** link (`screens/auth/LoginScreen.tsx:48`) → email → password → **Log in** (`LoginFormScreen.tsx:69`) |
| 4 | You land on **Home** (customer) or **Jobs** (provider). Both refetch on focus, so the cue is already there |

### Block 0: Nour is new (C, 0:30)

| # | s | Action | On screen | Point out | Say |
|---|---|---|---|---|---|
| 0.1 | 15 | Home, as left | Blue header with "Beirut"; bell with no dot; banner "Fixify AI ✦ Not sure who to call?"; trades grid | District chosen per account; the bell only gets a dot when the other side does something (`components/ui/NotificationBell.tsx:24-29`) | "Nour just moved to Beirut. She knows nobody to call." |
| 0.2 | 15 | **Jobs** tab | "No jobs yet. Jobs you book will show here." with "Find a provider" | Designed empty state (`screens/customer/JobsScreen.tsx:68-73`) | "Every list has an empty, loading and error state. This is the empty one." |

### Block 1: problem → AI → booking (C, 6:00)

| # | s | Action | On screen | Point out | Say |
|---|---|---|---|---|---|
| 1.1 | 15 | **Home** → banner **Ask Fixify AI** | "Tell us what's wrong" guide; tips "One photo of the whole area / One close-up"; "Or start with" chips | Chips only fill the box, they never send (`screens/customer/IntakeGuide.tsx:24-51`) | "She doesn't know whether this is an electrician's job. She just describes it." |
| 1.2 | 30 | Tap the text box → Ctrl+V the text → gallery icon → pick `socket-wide`, `socket-close` → **Send** | Thumbnails with ✕, then her bubble on the right with photos | Photos are compressed to 1280 px at 80 % before upload; 5 per message, 20 per session (`lib/photos.ts:7-8`, `stores/IntakeStore.ts:55-57`) | "A wide photo and a close-up, as the guide asks." |
| 1.3 | 30 | **Get diagnosis** | AI bubble "Fixify AI ✦" with a spinner: "Reading your 1 message and 2 photos. This usually takes 10–20 seconds." | Server answers **202** and analyses in the background; the app polls every 2 s while the chat is open (`stores/IntakeStore.ts:35-38,653-688`; server `controllers/intake.ts:77-84`) | "The server sends text and photos to Gemini; the phone polls until the result is ready." |
| 1.4 | 30 | Wait | **AI diagnosis** card: "AI suggestion · confirmed on site", title, confidence in words, safety note, the **What it noticed** items fading in one by one, **a buzz** | Stagger 80 ms (`lib/motion.ts:51-56`), haptic only when the result arrives while you wait (`IntakeStore.ts:496-502`, `lib/haptics.ts:11-17`) | "It's labelled a suggestion. The electrician confirms on site." |
| 1.5 | 30 | Under an observation: **See in photo** | Full-screen photo, a box on the scorch mark, caption "Where the AI looked. A suggestion, not a finding." | Gemini returns `[ymin,xmin,ymax,xmax]` on a 0–1000 scale; a malformed box is dropped, never fails the diagnosis (`components/ui/PhotoViewer.tsx:38-49,86-90`, `lib/diagnosis.ts:33-60`; server `libraries/intake.ts:76-110`) | "It shows *where* it looked, so you can tell if it's looking at the right thing." |
| 1.6 | 15 | Close the viewer; scroll: facts row, **Parts it may need** | Trade Electrician · kind of job · time on site; parts list | Parts are hidden on a low-confidence read (`screens/customer/DiagnosisCard.tsx:202-211`) | "Trade, job length and parts: the job length drives which slots she'll see." |
| ✂1.7 | 25 | **Share diagnosis** | Sheet "Share the diagnosis" with a preview card; "Include your photo" off | Off on every open: the photo shows the inside of her home (`screens/customer/ShareDiagnosisSheet.tsx:60-70`). Then the **generic Android share sheet**; WhatsApp is one target, there's no WhatsApp-specific code (`lib/share.ts:22-34`) | "In Lebanon people forward this on WhatsApp to a relative before calling anyone." Close the sheet **before** Android's chooser opens (contacts would show). |
| 1.8 | 25 | **Find providers** | Electrician list for Beirut, "Results (N) · Beirut", chips **Top rated / Lowest price / Soonest available**; cards with "from $", rating or New, maybe "Available today" | The search carries the diagnosed job length (`screens/customer/ProviderListScreen.tsx:51-57,99-111`, `ProviderCard.tsx:44-95`) | "No AI here: a plain SQL search, ranked by rating, then the soonest time (`libraries/provider-ranking.ts`)." |
| 1.9 | 15 | Tap **Lowest price**, then **Soonest available** | The list re-sorts, with a skeleton between | Each sort refetches (`ProviderListScreen.tsx:82-87`) | |
| 1.10 | 30 | Tap **Karim Mansour** | Profile: "Starting price $25.00", "New · On Fixify", **Call** button, bio, trades; **Available times** with "Times for a job of N h"; day chips and time chips; "No reviews yet" | Call opens the dialler (`tel:`; `lib/phone.ts:6-13`) — **don't tap it**, it leaves the app. Times are server-computed from weekly hours minus held time | "These times aren't hard-coded: working hours, minus his bookings, minus quotes he's holding, for a job of the length the AI estimated." |
| ✂1.11 | 10 | If a day has > 6 times: **Show all N times** | The day expands | Collapse after 6 (`screens/shared/SlotPicker.tsx:125-127`, `stores/ProviderProfileStore.ts:104-129`) | |
| 1.12 | 15 | Pick **today's first time** (≥ 2 h out) → **Request this time** | Booking form: summary card (provider, trade, day, time range, length) | No description field: it comes from the chat (`screens/customer/BookingScreen.tsx:112`) | |
| 1.13 | 15 | Tap **Send request** with the address empty | "Address is required" under the field | Validation shows after the first submit (`stores/BookingFormStore.ts:90-123`) | "Every input is validated with a visible message, on the phone and again on the server." |
| 1.14 | 40 | Address: `Mar Mikhael, Armenia Street, Bldg 18, 2nd floor` → **Pin your address on the map** → drag the map → **Use this location** | Map opens on Beirut; the pin lifts while dragging; "Drag the map to put the pin on your building" fades; back on the form a still map with "Pinned on the map · Change" | MapLibre and OpenFreeMap tiles, bounded to Lebanon (`components/ui/MapView.tsx`, `lib/geo.ts:27-30`); pin for directions only, search is by district (`screens/shared/MapPin.tsx`) | "The pin is only for the electrician's directions. Search stays by district." |
| 1.15 | 10 | **Directions for the provider**: `Green door next to the bakery, ring Haddad` | Counter appears near 250/300 | | |
| 1.16 | 20 | **Send request** | Check mark animation, **a buzz**, "Request sent / Karim will reply with a quote." + "Pinned on the map" | Shown only after the server's 201 (`BookingScreen.tsx:51-98`, `BookingFormStore.ts:210`) | "Nothing on screen claims success until the server confirms it." |
| 1.17 | 20 | **See your job** | Band **Waiting for a quote** (green), stepper Requested → Booked → In progress → Done; "Sent to Karim. They'll reply with a price."; Job details, AI diagnosis | Status labels and colours from one place (`lib/jobStatus.ts:37-42,129-161`) | "A job has a status, and separately a price state. That matters in a minute." |

### Switch 1: to Karim (P, 0:30)
Lands on **Jobs**:
- Header "Today: 1 visit · 1 request to answer" (or "Today: no visits · 1 request to answer") (`lib/providerText.ts:23-30`).
- Bell dot.
- Tab **To do 1**.
- Card with the blue **New request** band and "Send a quote" in blue (`screens/shared/JobCard.tsx:93-102`).
- No red tab badge while the Jobs tab is open; it hides on the focused tab (`screens/shared/RoleTabBar.tsx:40`).

### Block 2: Karim's brief and quote (P, 4:00)

| # | s | Action | On screen | Point out | Say |
|---|---|---|---|---|---|
| 2.1 | 20 | Bell → Activity | "Today", bold row with a dot: "Request sent · Nour · HH:MM" | The feed is built from `job_events`, only the other party's actions; unread = newer than `notifications_read_at` and no row in `notification_reads` (server `models-db/job-events.ts` `feedBranch`, migration 009) | "No push. The notification feed *is* the job's event log, filtered to what the other side did." |
| 2.2 | 15 | **Mark all as read** → back | The dot disappears, the bell dot goes | (`screens/shared/NotificationsScreen.tsx:41-58`) | |
| 2.3 | 40 | Tap the **New request** card → scroll | Next-step card (blue): "Nour is waiting for your quote."; **Where**: address, directions, a map preview with the pin, a **Directions** button; **The problem**; **AI diagnosis** "AI suggestion, check it on site" with **See in photo**; **From the customer**: her messages and photos | Provider reads customer photos only through the request (server `GET /intake-sessions/:id/photos/:photoId`, session owner or assigned provider) | "Karim gets a brief before he picks up the phone: her words, her photos, the AI's read, and where to go." |
| 2.4 | 10 | Point at **Directions** (don't tap) | — | Opens Google Maps at the pin; it's a search link, not navigation (`lib/geo.ts:48-50`) | "Directions hands off to Google Maps." |
| 2.5 | 35 | **Edit parts list** → change a quantity → **Add a part** `Wall socket 16A` → **Save parts** | Parts editor; back on the job, the updated list | The AI's parts are a starting point, stored with `source='ai'`; the provider's replace them (`screens/provider/PartsFormScreen.tsx`, server `PUT /requests/:id/items`) | "The AI suggests; the electrician owns the final list." |
| 2.6 | 20 | Footer **Send a quote** → type `0` → **Send quote** | "The price must be more than 0" | Price rules in one place (`lib/price.ts:16-22`); prices are decimal strings, never floats | "Prices never become floats. They stay decimal strings end to end." |
| 2.7 | 20 | Change it to `35` → **Send quote** | Back on the job: band **Quote sent**, "Waiting for Nour to accept your quote of $35.00." | A first quote **holds** the requested time for Karim and auto-declines his other overlapping, unquoted requests (server `libraries/quotes.ts:139-165`, `libraries/slot-reservation.ts`) | "From this moment the slot is held for her. No one else can book it." |
| 2.8 | 10 | Back → **Waiting** tab | Card in **Waiting 1** | Tabs To do / Waiting / Booked / Past with counts (`stores/JobsStore.ts:31-53`) | |
| ✂2.9 | 40 | **Account** → switch **Accepting new jobs** off → **Jobs** tab → back → switch on | "Saving…" with the switch disabled; on Jobs, "Not accepting new jobs. Customers can't book you right now."; back on | Never optimistic: the switch shows the saved value (`ProviderAccountScreen.tsx:53-77`) | "Every toggle waits for the server. A switch that flips back would be worse than a spinner." |
| ✂2.10 | 20 | Account → **Working hours** → look → back | "Same hours every day" switch, day chips, Start/End | Half-hour picker 06:00–22:00 (`lib/workingHours.ts:7-10`) | "Weekly hours are all the provider sets. Slots are derived." |
| ✂2.11 | 10 | **Reviews** tab | "No reviews yet. …" | | "Karim is new. We'll come back here." |

### Switch 2: to Nour (C, 0:30)
Lands on **Home**:
- Bell dot.
- Blue **Needs you** card with the job's title and "Review the quote of $35.00" (`screens/shared/UpNextCard.tsx:35-56`, `lib/jobStatus.ts:95-109`).
- **Jobs** tab red badge **1** (`components/ui/PillTabBar.tsx:60-67`).

### Block 3: accept, calendar, move the visit (C, 3:00)

| # | s | Action | On screen | Point out | Say |
|---|---|---|---|---|---|
| 3.1 | 15 | Point at the badge and the blue card | — | `yourTurnCount` counts jobs waiting on *you* (`stores/JobsStore.ts:143-147`); TalkBack reads "Jobs, 1 need you" | "The app answers one question first: is anything waiting on me?" |
| 3.2 | 20 | Bell → Notifications | "Quote: $35.00 · Karim", unread; tap it | Tapping marks read after the server confirms, then opens the job (`stores/NotificationsStore.ts:159-176`) | |
| 3.3 | 15 | Job: band **Quote to review** (white on blue), Quote card at the top | Price large, parts, "Accept to book {day}, {time}, or decline the quote." | ACTION tone = your move (`lib/jobStatus.ts:37-42`) | |
| ✂3.4 | 15 | **Decline** → dialog → **Keep quote** | "Decline this quote? Karim may send a new price, or you can cancel the request." | Destructive actions confirm first (`screens/customer/JobScreen.tsx:86-98`) | |
| 3.5 | 25 | **Accept** | Sheet "You're booked: Karim will come on … You'll pay $35.00 in cash when the job's done." **Buzz**. Band **Booked**, stepper on Booked | Server: one transaction sets `scheduled`, inserts the visit under a provider lock, writes `quote_accepted`; a 409 here means the slot went (`libraries/quotes.ts:302-390`) | "If the slot had been taken in between, she'd get 'This time was just taken. Pick another time' instead (§5)." |
| 3.6 | 20 | Sheet **Done** → **Visits** → **Add to calendar** | The phone's calendar app opens on a new event with the time, a 60-minute reminder, Beirut time zone → press Back | No permission needed (`lib/calendar.ts:22-38`, `screens/shared/VisitRows.tsx:57-70`) | "One tap into her own calendar, with no calendar permission." |
| 3.7 | 25 | Scroll down → **Cancel this job** | **3-button dialog**: "Cancel this job? The visit on … is freed and Karim is told. This is less than a day before the visit. If the time is the problem, you can propose a new one instead. This can't be undone." Buttons **Keep job · Cancel job · Propose a new time** | Copy per state (`lib/cancelText.ts:30-80`, `JobScreen.tsx:55-81`) | "Cancelling is always allowed, but the app steers you to the cheaper fix first." |
| 3.8 | 30 | **Propose a new time** → pick a time later **today** → **Propose this time** | Current time card, "The new time keeps the visit's length…"; back on the job, a block "New time proposed … Sent to Karim" with **Withdraw** | Customer times must fit his hours; past times refused (server `libraries/visit-rules.ts:53-100`) | "Rescheduling is a proposal. Karim accepts or declines." |
| ✂3.9 | 30 | Back → Home → **Electrician** → **Karim** → tap the time marked **"· Your booking"** | Warning "You already have a booking at this time." + **Open that booking** | The slot carries `conflictRequestId` for her own bookings (`screens/shared/SlotPicker.tsx:62-65`, `screens/customer/ProfileBookFooter.tsx:48-61`); server answers 409 `CUSTOMER_TIME_CONFLICT` otherwise | "She can't double-book herself. The server checks, and the app warns before she even tries." |

### Switch 3: to Karim (P, 0:30)
Lands on **Jobs**:
- **Visit today:** a blue **Needs you · Review the new time: …** Up-next card (`UpNextCard.tsx:35-56`).
- **Visit tomorrow:** no Up-next card. The cue is the **Booked** tab card with the blue line "Review the new time: …".
- Pull down if it looks stale.

### Block 4: start, before photo, follow-up, revised price (P, 3:00)

| # | s | Action | On screen | Point out | Say |
|---|---|---|---|---|---|
| 4.1 | 20 | Open the job → **Accept new time** | Proposal block goes; Visits shows the new time; band **Booked** | Accept re-checks the slot under the lock (server `libraries/visits.ts`) | |
| 4.2 | 15 | Footer **Start job** | Band **In progress**, "Visit under way." | Allowed up to 24 h early; late is always allowed (server `visit-rules.ts:142-155`) | "Every footer button is one server-validated transition." |
| 4.3 | 20 | **Add before** → **Choose from library** → `before.jpg` | Before grid gains a photo | Job photos belong to the request, both sides see them; ≤ 5 per batch, 30 per job (`screens/provider/JobPhotosSection.tsx`, `stores/JobPhotosStore.ts:17-18`) | |
| ✂4.4 | 35 | **Add a follow-up visit** → pick a time later today (or tomorrow morning, < 24 h) → **Book this visit** | "Booking this finishes the current visit…"; Visits: one **Done**, one **Scheduled** | One transaction: current visit done, new one reserved (server `libraries/visits.ts:298-367`) | "Real jobs aren't one visit: the part may need ordering." |
| 4.5 | 30 | **Revise the price** → `55` → **Why the price changed**: `The back box is burnt too and has to be replaced, plus a new 16A breaker.` → **Send new price** | Price card "New price sent $55.00"; next-step "Waiting for Nour to accept the new price of $55.00." | A revision only while in progress; needs a reason (server `libraries/quotes.ts:189-195`, `quote-rules.ts:16-46`; DB `chk_req_revision`) | "The price can change mid-job, but only with a reason the customer sees *before* agreeing." |
| ✂4.6 | 25 | Note **Mark as complete** is gone → **Cancel this job** → "Was any work done?" → **Yes, some was done** | A note explaining why it can't be completed yet (waiting for the new price / follow-up not started) | `completeBlocker` (`stores/ProviderJobStore.ts:294-302`, `screens/provider/ProviderJobScreen.tsx:62-107`) | "The UI mirrors the server's rules: you can't close a job with a price still in dispute." |

### Switch 4: to Nour (C, 0:30)
Lands on **Home**:
- Blue **Needs you · Review the new price of $55.00**.
- Jobs badge **1**, bell dot.

### Block 5: the revised price (C, 1:30)

| # | s | Action | On screen | Point out | Say |
|---|---|---|---|---|---|
| 5.1 | 25 | Bell → feed | "Job started", "1 before photo added", "Follow-up visit: …", "New price: $55.00 · The back box is burnt…" | 20 event types, one text map (`lib/jobEvents.ts:78-138`) | "Every action is an append-only event: the feed and the timeline are the same data." |
| 5.2 | 15 | Tap the price row → job | Band **New price to review** (blue); Quote card **New price** with the reason and "The provider found more work. Accept the new price or keep the agreed one." | | |
| 5.3 | 20 | **Accept** | Sheet "New price agreed: Karim will carry on at $55.00, paid in cash…"; buzz | Accepting copies `revised_price` to `price` (server `quotes.ts:255-329`) | "Declining keeps $35. Either way, nothing is final until the server says so." |
| 5.4 | 15 | **Done** → scroll to **Visits** and **Photos** | Two visits (Done, Scheduled), the before photo | | |

### Switch 5: to Karim (P, 0:30)
Lands on **Jobs**: bell dot ("Price accepted: $55.00").

### Block 6: finish and get paid (P, 2:00)

| # | s | Action | On screen | Point out | Say |
|---|---|---|---|---|---|
| 6.1 | 15 | Open the job → **Start next visit** (only if 4.4 ran; otherwise skip) | Visit 2 in progress | Same endpoint starts the next visit (server `libraries/requests.ts:288-320`) | |
| 6.2 | 15 | **Add after** → **Choose from library** → `after.jpg` | Before/after compare slider appears | (`components/ui/PhotoCompare.tsx`) | |
| 6.3 | 25 | **Mark as complete** → confirm **Mark complete** | Sheet "Job complete" with a check mark, buzz: "Nour can now review your work. When Nour pays you $55.00 in cash, mark it as paid." | (`screens/provider/JobCompletedSheet.tsx:11-31`) | |
| 6.4 | 25 | **Mark as paid (cash)** → confirm | **Job record** card: Done date, Visits 2, Agreed price $55.00, Paid in cash, before/after slider; buzz | No payments in-app by design: price agreed in-app, settled in cash (`JobFooterAction.tsx:42-54`) | "No card details anywhere. The app records that cash changed hands." |

### Switch 6: to Nour (C, 0:30)
Lands on **Home**: bell dot.

### Block 7: record and review (C, 1:30)

| # | s | Action | On screen | Point out | Say |
|---|---|---|---|---|---|
| 7.1 | 20 | **Jobs** → **Past** → the job | Band **Completed** (blue); **Job record** with "Paid in cash"; drag the before/after divider (it nudges once on appear) | (`screens/shared/JobRecordCard.tsx`, `lib/motion.ts:90-96`) | |
| 7.2 | 15 | Scroll to **Timeline** | Every event, "You · …" / "Karim · …" | Same `job_events` as the feed (`screens/shared/JobTimeline.tsx`) | "The whole story of the job, written by the server, never edited." |
| 7.3 | 30 | **Leave a review** → **Send review** with no stars → "Pick a rating from 1 to 5 stars" → tap 5 stars → `Found the burnt back box straight away and explained the new price before changing it.` → **Send review** | Error, then "Thanks for your review" with a check mark | One review per completed job, enforced by the DB (unique key and trigger `trg_reviews_completed`; server `models-db/reviews.ts:44-72`) | "The database refuses a review on a job that isn't completed, and a second review on the same job." |
| 7.4 | 25 | **Back to the job** → Home → **Electrician** → Karim | "★ 5.0 · 1 review"; the review under Reviews; Karim moves up under **Top rated** | Rating = average of all reviews, latest 20 shown (server `libraries/providers.ts:50`) | "That's the word of mouth, now searchable. Back to the slides." |

**Total:** about 1,410 s (~23:30) with every step, including 6 switches × 30 s. With the cut list (§4) it comes to about 20 min.

---

## 3. Coverage matrix

Each row lists the inventory item → the step that shows it (or "not shown" and why) → where it lives in the code.

### Customer

| Item | Shown in | Code |
|---|---|---|
| Onboarding (Welcome, 3 slides, Skip, Get started) | not shown: finished once per install, no reset in-app; covered on slides | `screens/onboarding/WelcomeScreen.tsx:22-49`, `stores/OnboardingStore.ts:51-56` |
| Login screen, login form, password reveal | each switch | `screens/auth/LoginScreen.tsx:32-48`, `LoginFormScreen.tsx:44-79` |
| Signup (customer and provider, trades step) | not shown: accounts exist; slides | `screens/auth/SignupScreen.tsx`, `ProviderTradesScreen.tsx` |
| Session-error screen | not shown: needs a failed session check | `screens/auth/SessionErrorScreen.tsx:17-25` |
| Forced sign-out notice (401) | not shown | `stores/AuthStore.ts:176-183` |
| Home district row | 0.1 | `screens/customer/CustomerHomeScreen.tsx:101-109` |
| Home bell dot | Switch 2, 4, 6 | `components/ui/NotificationBell.tsx:24-29` |
| Up-next "Needs you" (quote, new price) | Switch 2, 4 | `screens/shared/UpNextCard.tsx:35-56` |
| Up-next white with time | after 3.5 on Home (not stopped for) | `UpNextCard.tsx:59-94` |
| Jobs tab red badge | 3.1, Switch 4 | `components/ui/PillTabBar.tsx:60-67`, `stores/JobsStore.ts:143-147` |
| AI banner | 1.1 | `CustomerHomeScreen.tsx:130-138` |
| Trades grid, skeleton, error, empty | grid in 0.1; skeleton flashes on cold load; error and empty not shown | `CustomerHomeScreen.tsx:58-77,145-154` |
| Trade search with "Ask Fixify AI" on no match | not shown (cut for time) | `screens/customer/TradeSearchScreen.tsx:58-63` |
| Intake guide and chips | 1.1 | `screens/customer/IntakeGuide.tsx:24-51` |
| Gallery picker | 1.2 | `lib/photos.ts:31-38` |
| Camera and its permission denial | not shown: system camera, permission risk | `lib/photos.ts:40-45`, `IntakeStore.ts:394-398` |
| Composer limits and errors | not shown (talked in 1.2) | `IntakeStore.ts:333-349` |
| Pending bubble with spinner | 1.3 | `screens/customer/DiagnosisCard.tsx:164-183` |
| "Taking a little longer" (25 s) | only if Gemini is slow (§5) | `IntakeStore.ts:40,667-671` |
| 60 s give-up → failed card | only on failure (§5) | `IntakeStore.ts:661-665`, `DiagnosisCard.tsx:262-273` |
| Diagnosis card, confidence, safety note | 1.4 | `screens/shared/DiagnosisSection.tsx:68-140` |
| Observation stagger and haptic (the "AI animation") | 1.4. There is no other staged animation: spinner, then stagger | `lib/motion.ts:51-56`, `IntakeStore.ts:496-502` |
| Bounding boxes | 1.5 (full-screen viewer only, never on thumbnails) | `components/ui/PhotoViewer.tsx:38-49`, `lib/diagnosis.ts:33-60` |
| Parts it may need | 1.6 | `DiagnosisCard.tsx:202-211` |
| Ask bubble on medium/low confidence ("Add a close-up") | depends on the read; not forced | `DiagnosisCard.tsx:223-242`, `lib/confidence.ts:36-44` |
| noTrade card | not shown: needs a non-trade problem | `DiagnosisCard.tsx:247-259` |
| AI not configured → "Choose the trade" | not shown | `IntakeStore.ts:560` |
| Attempt cap (3) | not shown | `api/intake.ts:163`, `IntakeStore.ts:559` |
| New problem confirm | not shown | `screens/customer/IntakeChatScreen.tsx:53-75` |
| Share sheet and photo switch | ✂1.7 | `ShareDiagnosisSheet.tsx:60-70`, `lib/share.ts:22-34` |
| WhatsApp share | 1.7, as a target of the generic share sheet; no dedicated code | `lib/share.ts:28-32` |
| Find providers (matching) | 1.8 | `DiagnosisCard.tsx:213-215` |
| Sort chips | 1.9 | `ProviderListScreen.tsx:24-28,99-111` |
| "Available today" stamp | 1.8 if a provider has a slot today | `ProviderCard.tsx:81` |
| Provider list empty ("No one offers this trade in …") | not shown | `ProviderListScreen.tsx:123-137` |
| District picker | not shown (set in setup) | `screens/customer/DistrictPickerScreen.tsx` |
| Profile stats "New · On Fixify" → rating | 1.10 → 7.4 | `ProviderProfileScreen.tsx:101-109` |
| Call button | 1.10 (pointed at, not tapped) | `screens/shared/CallButton.tsx`, `lib/phone.ts:6-13` |
| Duration chips | only when not from a session; a session shows "Times for a job of N h" | `screens/customer/ProfileSlotsSection.tsx:32-46` |
| Slot picker, Show all | 1.10, ✂1.11 | `SlotPicker.tsx:74-130` |
| "· Your booking" clash | ✂3.9 | `SlotPicker.tsx:62-65`, `ProfileBookFooter.tsx:48-61` |
| "Not accepting new jobs right now." on the profile | not shown (would need Karim paused during C time) | `ProfileSlotsSection.tsx:47-48` |
| Booking form validation | 1.13 | `BookingFormStore.ts:90-123` |
| Map picker, pin lift, hint | 1.14 | `MapPickerScreen.tsx`, `screens/shared/MapPin.tsx:17-21` |
| Locate button and its errors | not shown (permission prompt risk) | `MapPickerScreen.tsx:82-89`, `stores/MapPickerStore.ts:20-25` |
| Urgent switch | visible in 1.12–1.16, not toggled | `BookingScreen.tsx`, `BookingFormStore.ts:140-149` |
| Booking errors SLOT_HELD and CUSTOMER_TIME_CONFLICT | not triggered here (3.9 shows the clash on the profile instead) | `BookingFormStore.ts:40-50`, `BookingScreen.tsx:150-160` |
| Booking success animation and haptic | 1.16 | `components/ui/SuccessMark.tsx`, `BookingFormStore.ts:210` |
| Jobs tabs with counts | 0.2 (empty), 7.1 | `screens/shared/JobTabs.tsx:21-46` |
| Status chips: Waiting for a quote / Quote to review / Booked / In progress / New price to review / Completed | 1.17, 3.3, 3.5, Switch 4, 5.2, 7.1 | `lib/jobStatus.ts:129-161` |
| Chips: Time taken / Declined / Cancelled / Expired | not shown: needs a second customer, a reject, or 24 h; described in Q&A | `lib/jobStatus.ts:129-173` |
| Stepper | 1.17 onward | `lib/jobStatus.ts:287-303`, `components/ui/StatusSteps.tsx` |
| Next-step card lines | 1.17, 3.5, 5.2, 7.1 | `stores/JobStore.ts:418-462` |
| Quote card first quote, decline confirm | 3.3, ✂3.4 | `screens/customer/QuoteCard.tsx`, `JobScreen.tsx:86-98` |
| **409 "This time was just taken" → Pick another time** | **not shown live**: the quote's hold means no other booking can take the slot from one phone; explained at 3.5 and in Q&A | `JobStore.ts:61-63,117-124,489-494`, `QuoteCard.tsx:99-127`; server `slot-reservation.ts:67-83`, `models-db/visits.ts:180-182` |
| Requested time passed → "Pick a new time" | not shown: needs the time to pass | `JobScreen.tsx:274-283`, `JobStore.ts:498-504` |
| "You're booked" sheet and haptic | 3.5 | `JobScreen.tsx:111-144`, `JobStore.ts:580-588` |
| Revised quote with reason | 5.2–5.3 | `QuoteCard.tsx`, `JobStore.ts` |
| Add to calendar | 3.6 | `lib/calendar.ts:22-38` |
| Propose a new time and the proposal block (Withdraw) | 3.8 | `screens/shared/RescheduleScreen.tsx`, `VisitProposal.tsx:31-95` |
| Proposal accept / keep from the customer side | not shown (Karim proposes nothing) | `VisitProposal.tsx:66-92` |
| Running late / Missed visit | **not shown**: needs real time past the booked start; described | `lib/jobStatus.ts:177-216` |
| Where section ("Pinned on the map" text; the customer gets no map) | 1.17 | `screens/shared/WhereSection.tsx`, `JobScreen.tsx:313-320` |
| Late diagnosis label (`isLate`) | not shown: needs booking before the analysis ends | `JobStore.ts:213-215`; server `request-reads.ts:151-153` |
| Photos and before/after slider | 5.4, 7.1 | `screens/shared/JobPhotoGroups.tsx`, `components/ui/PhotoCompare.tsx` |
| Timeline | 7.2 | `screens/shared/JobTimeline.tsx`, `lib/jobEvents.ts:196-206` |
| Cancel confirm per state (3-button) | 3.7 | `lib/cancelText.ts:30-80`, `JobScreen.tsx:55-81` |
| "Describe the problem again to book" | not shown (cancelled-from-intake job) | `JobStore.ts:406-408` |
| Job record card "Paid in cash" | 7.1 | `screens/shared/JobRecordCard.tsx`, `lib/jobStatus.ts:326-331` |
| Notifications: unread, tap to read, Mark all as read, empty | 3.2, 5.1, (empty: setup check) | `screens/shared/NotificationsScreen.tsx`, `stores/NotificationsStore.ts:131-176` |
| Review validation and success | 7.3 | `screens/customer/ReviewFormScreen.tsx`, `stores/ReviewFormStore.ts:9-23` |
| Account, edit details, log-out confirm | each switch (log out); edit details not shown | `screens/customer/AccountScreen.tsx`, `screens/shared/EditDetailsScreen.tsx` |
| Skeletons | flashes on loads (Home grid, lists, job) | `components/ui/Skeleton.tsx:40-44` |
| Error states with Retry | not shown (§5 if the network fails) | e.g. `CustomerHomeScreen.tsx:145-150` |
| Toasts | none exist; messages are inline notices, native alerts or sheets | — |

### Provider

| Item | Shown in | Code |
|---|---|---|
| Header "Today: …" | Switch 1 | `ProviderHomeScreen.tsx:157-161`, `lib/providerText.ts:23-30` |
| Bell dot → Activity | 2.1 | `ProviderHomeScreen.tsx:162-165` |
| Up-next "Needs you · Review the new time" | Switch 3 (visit today only) | `UpNextCard.tsx:35-56` |
| Tabs To do / Waiting / Booked / Past with counts | Switch 1, 2.8 | `stores/JobsStore.ts:31-53,79-86` |
| Chips New request (ACTION) / Quote sent / Booked / In progress / New price sent / Completed | Switch 1, 2.7, 4.1–4.5, 6.3 | `lib/jobStatus.ts:129-161` |
| Jobs tab badge (hidden on the focused tab) | visible when Karim is on another tab with work waiting (e.g. 2.9) | `RoleTabBar.tsx:40` |
| Empty dashboard and setup prompts | setup check (1.3); prompts not shown (Karim is set up) | `ProviderHomeScreen.tsx:92-126,184-193` |
| Paused notice | ✂2.9 | `ProviderHomeScreen.tsx:43-65` |
| Job brief: problem, AI diagnosis, boxes, customer messages | 2.3 | `screens/provider/ProviderJobScreen.tsx:285-320`, `ProviderJobStore.ts:621-645` |
| Map preview and Directions | 2.3–2.4 (Directions not tapped) | `screens/shared/PinMap.tsx`, `lib/geo.ts:48-50` |
| Parts editor and validation | 2.5 | `screens/provider/PartsFormScreen.tsx`, `stores/PartsFormStore.ts:15-19,52-61` |
| Quote form and validation | 2.6–2.7 | `screens/provider/QuoteFormScreen.tsx`, `lib/price.ts:16-22` |
| Quote errors SLOT_HELD / REQUESTED_START_PASSED | not shown | `stores/QuoteFormStore.ts:10-42` |
| Decline request (confirm) | not shown (cut; would end the story) | `ProviderJobScreen.tsx:51-59,423-430` |
| Accept new time | 4.1 | `VisitProposal.tsx:77` |
| Start job / Start next visit / off-day confirm | 4.2, 6.1 (confirm only on an afternoon demo) | `JobFooterAction.tsx:26-39,94`, `ProviderJobStore.ts:400-421` |
| Photos: Add before/after, library sheet | 4.3, 6.2 | `JobPhotosSection.tsx:27-98` |
| Follow-up visit | ✂4.4 | `screens/provider/FollowUpFormScreen.tsx`, `FollowUpFormStore.ts` |
| Revise the price | 4.5 | `QuoteFormScreen.tsx:44-57,128-145` |
| "Was any work done?" and completeBlocker | ✂4.6 | `ProviderJobScreen.tsx:62-107`, `ProviderJobStore.ts:294-302` |
| Mark as complete sheet and haptic | 6.3 | `JobCompletedSheet.tsx`, `ProviderJobStore.ts:710` |
| Mark as paid (cash) confirm and haptic | 6.4 | `JobFooterAction.tsx:42-54`, `ProviderJobStore.ts:722` |
| Job record card (provider) | 6.4 | `ProviderJobScreen.tsx:232-236` |
| Move visit (provider proposes) | not shown (the customer proposes in 3.8) | `app/(provider)/move-visit/[id].tsx` |
| Missed visit "Did this visit happen?" / Running late / long-running | **not shown**: needs real time; described | `ProviderJobStore.ts:546-578` |
| Add to calendar (provider) | not shown (shown on the customer side) | `VisitRows.tsx:57-70` |
| Activity feed | 2.1–2.2 | `screens/shared/NotificationsScreen.tsx` |
| Accepting switch | ✂2.9 | `ProviderAccountScreen.tsx:53-77` |
| Working hours, day, time picker | ✂2.10 (look only) | `WorkingHoursScreen.tsx`, `WorkingHoursDayScreen.tsx`, `WorkingHoursTimeScreen.tsx` |
| Trades and rates | not shown (seen as rows in 2.9) | `screens/provider/CategoriesFormScreen.tsx` |
| District (area) | not shown | `screens/provider/ProviderAreaScreen.tsx` |
| Reviews: empty → new review | ✂2.11 (empty); the new review is shown from the customer side in 7.4 | `ReviewsScreen.tsx:49-89` |

### Server

| Item | Shown in | Code |
|---|---|---|
| Lifecycle transitions | 1.16 → 6.4 | `libraries/request-state-machine.ts:13-55` |
| Quote hold and auto-reject (Time taken) | said at 2.7; auto-reject not shown | `libraries/quotes.ts:139-165` |
| Expiry sweep (`request_expired`) | not shown (24 h) | `libraries/requests.ts:203-256`, `server.ts:29-30` |
| Gemini hedge (12 s → fallback model, 45 s cap) | Q&A at 1.3 | `libraries/ai/hedged-diagnose.ts:11-12` |
| Diagnosis cache | setup (1.5) | `libraries/ai/diagnosis-cache.ts:10-17` |
| Job event types (20) | feed at 2.1, 3.2, 5.1; timeline at 7.2 | `constants/job-event-type.ts`, `libraries/event-entries.ts:14-44` |
| `/health`, forgot/reset/change password, `/docs` | **no client UI** | `app.ts:38-51`, `routes/auth.ts`, `routes/users.ts`, `routes/docs.ts` |
| Visit status `en_route` | **never written**; the client label "On the way" is unreachable | `constants/visit-status.ts`, `lib/jobStatus.ts:278` |
| Photo kind `extra` | displayed as "More", but no button adds it | `JobPhotosSection.tsx:17,86` |

### Every job event type: shown, and who sees it
The feed shows the **other party's** events. An event with no actor (`request_expired`) shows to both.

| Event | Feed text (`lib/jobEvents.ts:78-138`) | Seen by | Demo step |
|---|---|---|---|
| request_created | Request sent | P | 2.1 |
| quote_proposed | Quote: $X / New price: $X · reason | C | 3.2, 5.1 |
| quote_accepted | Price accepted: $X | P | Switch 5 |
| quote_declined | Price declined / New price declined: $X | P | not shown |
| requested_start_changed | Time changed to … (· quote withdrawn) | P | not shown |
| request_started | Job started | C | 5.1 |
| request_completed | Job completed | C | 7.1 |
| request_paid | Paid in cash: $X | C | 7.1 |
| request_rejected | Job declined | C | not shown |
| request_auto_rejected | Time taken by another quote | C | not shown |
| request_cancelled | Job cancelled | other party | not shown |
| request_expired | Expired: the requested time passed with no booking | both | not shown |
| review_created | Review left | P | not shown (cut with the last switch) |
| photos_added | N before/after photos added | C | 5.1 |
| visit_added | Follow-up visit: … | C | 5.1 (if 4.4 ran) |
| visit_reschedule_proposed | New time proposed: … | P | Switch 3 (in the feed) |
| visit_rescheduled | Visit moved to … | C (the proposer) | 7.1 feed |
| visit_reschedule_declined | New time declined | proposer | not shown |
| visit_reschedule_withdrawn | New time withdrawn | other party | not shown |
| request_items_updated | Parts list updated | C | 3.2 feed |

---

## 4. Cut list (in this order)

| Order | Cut | Saves | What the demo loses |
|---|---|---|---|
| 1 | 2.9–2.11 Account tour, paused notice, empty reviews | 70 s | The never-optimistic toggle; the provider's settings (mention them on slides) |
| 2 | 3.4 Decline confirm | 15 s | A destructive-action confirm (3.7 still shows one) |
| 3 | 3.9 "· Your booking" clash | 30 s | The only conflict path shown live |
| 4 | 4.6 "Was any work done?" | 25 s | The client mirroring the server's completion rules |
| 5 | 1.7 Share sheet | 25 s | The share/privacy switch |
| 6 | 1.11 Show all times | 10 s | The 6-time collapse |
| 7 | 4.4 + 6.1 Follow-up visit | 50 s | Multi-visit jobs ("2 visits" in the record) |
| 8 (emergency) | Blocks 4.5 + 5 + Switch 5 (no revised price) | ~2.5 min | The revised-price flow, plus one switch: P does 4.1–4.3, 6.2–6.4 in one block, then C reviews |

Cuts 1–6 take ~2:55 off the ~23:30 total, giving ~20:35. Add cut 7 to land at ~19:45.

---

## 5. Failure plan

| Risk | Symptom | Do this |
|---|---|---|
| **Gemini slow** | Spinner past 25 s; text changes to "Taking a little longer than usual." | Keep talking: the server hedges to the fallback model at 12 s and caps at 45 s (`libraries/ai/hedged-diagnose.ts:11-12`). Wait until ~40 s. |
| **Gemini fails / times out** | "We couldn't diagnose this." with **Choose the trade** / **Try again** (`DiagnosisCard.tsx:262-273`) | **Don't retry on stage.** Say "this is the designed failure path". Tap **Choose the trade** → **Electrician** and continue at 1.8. The booking works the same; there are no AI parts and Karim's brief has no diagnosis. Show the AI part from the backup recording on the laptop afterwards, if you have one. |
| AI names another trade or no trade | Diagnosis says e.g. Appliance Repair, or "This doesn't match a trade we cover." | **Change trade** / **Choose the trade** → Electrician. The diagnosis then isn't attached to the booking (trade mismatch, server `booking-from-session.ts:19-38`). Say so honestly. |
| Network drop | Spinners, then after 15 s an error notice or "Retry" (`lib/apiClient.ts:12`) | Switch the phone to mobile data, then tap **Retry** or pull down. Never tap an action twice: transitions aren't retried, and a 409 means the first one landed. |
| Stale screen after a switch | The cue isn't there | Pull down. Lists and the job screen refetch on focus and on pull only (`JobScreen.tsx:151-159,238-244`). |
| **409 on any action** | Notice "This job changed. Here's the latest." (`stores/JobStore.ts:64`) | It's the designed path: the screen refetched. Read the new state and continue. |
| 409 on Accept ("This time was just taken") | Notice and **Pick another time** | Shouldn't happen (the quote holds the slot). If it does: **Pick another time** → choose → **Use this time**. The retime pop isn't covered by CR3, but its screen has no text field, so CR1's crash can't occur there. If the app closes anyway, reopen it; the server state is safe. |
| Start refused "This visit is booked for …" | Start more than 24 h early | You booked too far out (§1.1). Use **Propose a new time** for today, then switch to C to accept. That costs 2 switches; better to cut the follow-up. |
| Map tiles don't load | Grey map, or "Couldn't load the map…" with Retry (`MapPickerScreen.tsx:38-44`) | Tap Retry once. If it fails again, go back and send the request without a pin: the pin is optional. Mention that tiles come from OpenFreeMap. |
| 429 on login | "Too many requests" on the login form | The 20-per-15-min budget is spent (`middlewares/rate-limit.ts:14`). It can't be bypassed: continue with the slides on the remaining steps, or wait. Prevent it with §1.2. |
| No slots on Karim's profile | "No free time in the next 7 days…" or no today chips | Wrong day or time (§1.1), or Karim's hours were changed. Pick a later day chip. |
| An OS dialog appears (permissions, battery) | Overlay on scrcpy | Dismiss it. All permission-using paths (camera, locate) are avoided in this script. |

---

## 6. Likely jury questions (one-line answers)

| At step | Question | Answer |
|---|---|---|
| 0.1 | What's the stack? | Expo React Native + TypeScript + MobX on the phone; Express + TypeScript REST, MySQL 8 InnoDB, own bcrypt/JWT auth on an Oracle VM over HTTPS (`src/lib/apiClient.ts`; server `app.ts`). |
| 0.1 | How is state managed? | One MobX store per domain owns its data, loading and error; screens are observers with no `useState` (`src/stores/`). |
| 1.3 | Why poll, not websockets? | Analysis is the one async job; the server answers 202 and the phone polls every 2 s only while the chat is focused, stopping at 60 s (`stores/IntakeStore.ts:35-38,600-605,653-688`). Real-time was out of scope. |
| 1.3 | What if Gemini hangs? | The server starts a fallback model after 12 s and gives up at 45 s; failure is a status, not an exception, and the UI has a designed state (`ai/hedged-diagnose.ts:11-12`, `intake-analysis.ts:181-188`). |
| 1.3 | Can a user spam the AI? | 3 analyses per session and 10 per hour per user (`intake-analysis.ts:65-127`, `middlewares/rate-limit.ts:27`). |
| 1.4 | How do you stop hallucinated output? | JSON-schema output; the server validates it, drops bad boxes and maps the category to a real trade or null (`ai/diagnosis-schema.ts:52-64`, `libraries/intake.ts:76-110,190-206`). |
| 1.5 | How are the boxes drawn? | `[ymin,xmin,ymax,xmax]` on 0–1000, scaled onto the rendered photo in the viewer (`lib/diagnosis.ts:33-60`, `components/ui/PhotoViewer.tsx:38-49`). |
| 1.8 | Is matching AI? | No. SQL by trade, district and accepting, then ranking by rating, price or availability (`libraries/providers.ts`, `provider-ranking.ts`). |
| 1.10 | Where do the times come from? | Weekly hours minus open visits and quoted requests, on a 30-min grid, ≥ 2 h ahead, 7 days (`libraries/slot-rules.ts:99-131`, `providers.ts:69-110`). |
| 1.10 | Timezones? | Every time is a Beirut wall-clock `DATETIME(3)` string with no offset; never `new Date(string)`, never UTC conversion (`lib/dateTime.ts`; server `format-datetime.ts:38`). The server refuses to boot if MySQL's clock isn't Beirut (`models-db/pool.ts:42-54`). |
| 1.16 | Optimistic UI? | None. Every action awaits the server and refetches (`stores/JobStore.ts:687-715`, `ProviderJobStore.ts:804-836`). |
| 2.1 | How do notifications work without push? | The feed is `job_events` filtered to the other party; unread = after `notifications_read_at` with no `notification_reads` row; refreshed on focus and pull (`models-db/job-events.ts`, migration 009). |
| 2.6 | Why strings for prices? | DECIMAL(10,2) on the server and decimal strings in the client, formatted in one place, never parsed to float (`lib/price.ts`). |
| 2.7 | What stops double-booking? | A provider-level lock in a transaction (`slot-reservation.ts:67-83`), plus a unique key `uq_visits_provider_active_slot` as the DB backstop (`schema.sql:204-209`). |
| 3.5 | What if two customers accept the same slot? | The second gets 409 "This time was just taken. Pick another time", and the app offers **Pick another time** (`JobStore.ts:117-124`, `QuoteCard.tsx:99-127`). A first quote already holds the time, so it can't arise from one phone today. |
| 3.7 | Who can cancel, and when? | The customer any time before completion; the provider once booked; enforced by a role-aware transition table (`libraries/request-state-machine.ts:13-55`). |
| 3.9 | Can a customer double-book herself? | No: 409 `CUSTOMER_TIME_CONFLICT`, and slots already flag her own bookings (`visit-rules.ts:162-176`, `SlotPicker.tsx:62-65`). |
| 4.2 | Can the provider start any time? | Up to 24 h early; late is allowed (`visit-rules.ts:142-155`). |
| 4.5 | Can the provider raise the price at will? | Only while in progress, with a reason, and the customer must accept before the job can complete (`quote-rules.ts:16-46`, `requests.ts:355-401`; DB `chk_req_revision`). |
| 6.4 | Payments? | Out of scope by design: price agreed in-app, settled in cash, recorded by the provider (`libraries/requests.ts:407-450`). |
| 7.3 | Fake reviews? | Only the job's customer, only once completed, once per job: a DB trigger and a unique key (`models-db/reviews.ts:44-72`, `trg_reviews_completed`). |
| any | Testing? | Jest on stores and lib logic (`npm test`), server unit tests on the state machine, slot, quote and visit rules (`*.test.ts`), a 65-step smoke script against `fixify_verify` (`scripts/smoke.ts`), Maestro flows (`.maestro/`). |
| any | What's missing? | No push, no chat, no payments, no admin, by scope (CLAUDE.md "Out of scope"); known gaps in §7. |

---

## 7. Found in the inventory: no UI, broken, unfinished or unreachable (not fixed)

**Server features with no client UI**
- `GET /health`.
- `POST /auth/forgot-password` and `/auth/reset-password`: the token is never delivered.
- `POST /users/me/password`.
- `/docs`.
- Visit status `en_route` is never written.
- Photo kind `extra` has no add button.

**Client issues**
1. **Fixed (PQ1).** The late copy told the provider to "call X", with no customer phone in the API; it now says "propose a new time". The provider still has no way to phone the customer (server: never selected).
2. **Fixed (PQ1).** Past the requested time, the provider screen said "You can still send a quote" though the server refuses (REQUESTED_START_PASSED); Send quote is now hidden and the notice says the customer picks a new time first.
3. **Pausing blocks existing jobs.** A paused provider can't add a follow-up or propose a new time on them, because any 409 on slots reads as "not accepting" (`FollowUpFormStore.ts:195`, `RescheduleFormStore.ts:225`).
4. **Directions** is a Google Maps *search* URL, not navigation (`lib/geo.ts:48-50`).
5. **The provider never sees the revision reason.** It is rendered on the customer screen only (`JobScreen.tsx:199`).
6. **Notification rows don't name the trade**, though `categoryName` is in the payload (`api/notifications.ts:10`).
7. **The provider header miscounts.** It labels a customer's new-time proposal a "request to answer" (`ProviderHomeScreen.tsx:159`, `providerText.ts:29`).
8. **Re-entering intake after booking** shows "This problem has been booked." for one extra tap (`IntakeStore.ts:506`, `openIntake.ts:8`).
9. **The customer retime pop isn't covered by CR3**, but it is not a crash risk: CR1's crash needed a text field re-enabled as the screen popped, and the retime screen has none; at most the button flickers for a frame (`ProfileBookFooter.tsx:26-30`). Not checked on the phone.
10. **Phone checks still owed** for NT1, BC1, CR3 and others (PROGRESS.md).
11. **Two clocks are mixed.** Late/missed use the Beirut conversion, while "today" uses the device date (`lib/dateTime.ts:49-52,89-101`). The flags have no timer and only flip on a re-render.
12. **"Expired"** reads "Cancelled" until the timeline loads, and never shows on list cards (`ProviderJobStore.ts:189-197`).
13. **"The customer left a review"** shows only inside the paid record card (`ProviderJobScreen.tsx:232-236`).
14. **No in-app edit** for bio or years of experience (`api/providers.ts:138`).
15. **Working hours can be wiped.** They open blank if the profile never loaded, and saving then sends an empty week (`WorkingHoursFormStore.ts:68`).
16. **No way back to "All districts"** once one is chosen (`stores/DistrictStore.ts`).
17. **Only the Home bell opens Notifications.** The Jobs and Account tabs have none.
18. **The customer job screen has no map**, only the text "Pinned on the map".
19. **Dead getters**: `JobStore.isPaid` and `BookingFormStore.hasDraft`. The `OPEN_ACCOUNT` branch of `RescheduleScreen` is dead on the customer side (`RescheduleScreen.tsx:35`).
20. **A sign-out deletes the stored intake session** (`IntakeStore.ts:613-617`). That is why the AI fallback is a cache warm-up, not a pre-analysed session.

---

## Appendix: what was run (all read-only)

| Tool / command | Purpose |
|---|---|
| `Glob src/app/**/*.tsx` | route list |
| `cd ../fixify-server && ls src src/routes src/libraries; ls; head package.json` | server layout |
| `Read` memory: `reference_device_testing.md`, `project_demo_run.md`, `feedback_ask_phone_backend.md`; `.claude/skills/demo-run/SKILL.md`; `~/.claude/plans/i-want-you-to-deep-honey.md` | accounts, prior demo plans |
| `Grep` server `*.md` for deploy / DB host | how live is reached |
| `which mysql`; listing `../fixify-server/.env` keys with values redacted | DB access |
| A mysql `SHOW DATABASES` attempt | **blocked by `.claude/hooks/guard.mjs`; not retried; no DB was queried** |
| `git log --oneline -15`; `ls docs`; `grep` PROGRESS.md for demo | state |
| `ls docs/demo`; `Read` `demo-script.md`, `seed-stage.sql`; `cat cleanup-stage.sql` | earlier demo prep |
| `grep` `schema.sql` for `notifications_read_at` / `notification_reads`; `ls migrations` | schema |
| `sed -n` and `Grep` on `src/stores/IntakeStore.ts` | session persistence and sign-out reset |
| `Grep` for button labels across `src/**/*.tsx`; `grep` in auth, quote card, photos, tabs, providerText | exact labels and lines |
| Three read-only Explore sweeps (customer UI, provider UI, server) | the inventory; no edits, no network, no DB, no Gemini |

**Not verified:**
- Live data and the accounts' state.
- That the diagnosis cache hits for identical input on this device.
- The installed APK version.
- Any step on the phone.

Line numbers are as of commit `ad8399e`.
