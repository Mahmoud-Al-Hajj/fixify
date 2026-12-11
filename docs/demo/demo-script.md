# Fixify demo script (6 minutes)

Superseded by `runsheet.md` (2026-12-05).

One plumbing job end to end, then the seeded multi-visit job. **C** is the customer on the
phone (scrcpy), signed in as `nour@stage.fixify`. **P** is the provider in the emulator, signed
in as `georges@stage.fixify`. The password is `Demo1234!` for both. Labels are quoted exactly
as the app shows them.

## Before you go on stage

- Run `docs/demo/seed-stage.sql` on live `fixify` that morning. Its dates are relative to the
  day it runs. To reset between rehearsals, run it again: it clears the previous run first.
  `cleanup-stage.sql` removes the stage data on its own.
- Both devices run the release APK (`npx eas-cli@27.10.0 build -p android --profile preview`)
  and are signed in. P sits on the Jobs tab, C on Home.
- On C, the gallery holds two photos of a leaking sink trap: the whole area and a close-up. On
  P, the gallery holds one before photo and one after photo. Push them with
  `adb -s emulator-5554 push` and open them once in the gallery app so they get indexed.
- The district on C is Beirut. Not a Sunday: Georges works Monday to Saturday.
- **No screen updates by itself.** An app refetches only when a screen opens, or when you pull
  down. So every switch to the other device starts with a **pull down**.

## Script

| # | Dev | Tap | Say | s |
|---|-----|-----|-----|---|
| 1 | — | (title slide) | "In Lebanon, finding a plumber or electrician still means asking around. Fixify replaces word of mouth with a searchable, rated marketplace." | 20 |
| 2 | C | Home → **"Ask Fixify AI"** → type "Water is leaking under my kitchen sink, there's a puddle every morning" → **"Add photos from gallery"** → pick both → **"Send"** | "The customer describes the problem the way they'd tell a friend, with a wide photo and a close-up." | 35 |
| 3 | C | **"Get diagnosis"**. *This is the AI call: the server sends the text and photos to the model, and the app polls until the result is ready.* While the bubble shows "…This usually takes 10–20 seconds.": | "The model reads the photos and returns a trade, the kind of job, the time on site and the parts it may need. It's labelled a suggestion. The provider confirms it on site." When it lands: point at **"AI diagnosis"**, **"What it noticed"**, **"Parts it may need"**. | 35 |
| 4 | C | **"Find providers"** → the Plumber list (sorted **"Top rated"**) → tap **Georges Abi Nader** → scroll to **"Available times"** → a day chip → a time chip → **"Request this time"** | "These times aren't hard-coded. The server works them out from Georges's weekly hours minus his booked visits, for the job length the AI estimated." | 30 |
| 5 | C | **"Address"** → type a street → **"Pin your address on the map"** → drag → **"Use this location"** → **"Directions for the provider"** → "Blue gate, 3rd floor" → **"Send request"** → **"See your job"** | "The pin and the directions are for the provider only. Search is by district." | 35 |
| 6 | P | Jobs tab → **pull down** → **"To do"** → the new card → scroll through **"The problem"** (the customer's messages), **"AI diagnosis"** ("AI suggestion, check it on site"), and the Where card with the pin | "Georges gets a ready-made brief: the customer's words and photos, the AI's read, and where to go." | 25 |
| 7 | P | **"Edit parts list"** → change a quantity or **"Add a part"** → **"Save parts"** | "The AI's parts list is a starting point. The provider owns the final list." | 20 |
| 8 | P | **"Send a quote"** → **"Your price"** → e.g. 45 → **"Send quote"** | "Price is agreed in the app and paid in cash. No card details anywhere." | 15 |
| 9 | C | **pull down** on the job → Quote card → **"Accept"** → **"You're booked"** → **"Done"** | "Nothing changes on screen until the server confirms it. If the slot was taken meanwhile, the app says so and offers another time." | 20 |
| 10 | P | **pull down** → **"Start job"** (if the time isn't now: **"Start this job now?"** → **"Start now"**) → **"Add before"** → **"Choose from library"** → **"Add after"** → same → **"Mark as complete"** → **"Mark complete"** → **"Done"** → **"Mark as paid (cash)"** → **"Mark paid"** | "Each step is one server-validated transition. Before and after photos belong to the job, so both sides see them." | 40 |
| 11 | C | **pull down** → **"Job record"** (drag the before/after divider) → scroll to **"Timeline"** → **"Leave a review"** → 5 stars → a line → **"Send review"** | "The timeline is an append-only log of every action, and the same log feeds the notifications. A review is only possible on a completed job, once per job, and the database enforces both rules." | 35 |
| 12 | C | back → **Jobs** tab → the **Plumber** job "water heater…" → **"Visits"** (two: the first moved by a day and done, the next one booked) → the Quote card's **"New price"** and its reason → **"Timeline"** | "Real jobs aren't one visit. This one was rescheduled, needed a follow-up, and the price changed mid-job, with the reason shown to the customer before they accept." | 25 |
| 13 | — | (architecture slide) | "Expo React Native with MobX stores, talking to an Express and TypeScript REST API with our own JWT and bcrypt auth, on MySQL 8 on an Oracle VM over HTTPS. The server owns every state change, and the client only shows what the server confirmed." | 25 |

Total ≈ 360 s.

## Your outline vs the app

- **"Recommended providers"**: there is no recommendation screen. "Find providers" opens the
  trade's list, sorted "Top rated" by default (rating, then the soonest time). Say "ranked",
  not "recommended".
- **"Issue card"**: no card is labelled that way. The provider sees "The problem" and
  "AI diagnosis". The issue card is the API's name for them.
- **"Start visit"**: there's no per-visit start. The footer button is "Start job". On a job with
  a follow-up booked, it reads "Start next visit".
- **Photos**: only "Add before" and "Add after". There's no third photo button.
- **Start confirm**: booking a later time makes step 10 show "Start this job now?". Book the
  earliest time today to skip it, or keep the confirm. It's a single tap.
- **The seeded job has no photos.** The seed can't upload files. To show photos there, add one
  from P in a rehearsal. It survives until the seed runs again.

## If something goes wrong

- **A screen looks stale**: pull down. Never tap twice: a 409 just means the other side already
  acted, and the app refetches.
- **The AI says it couldn't diagnose**: tap "Choose the trade" → Plumber, and carry on from
  step 4. The flow is the same, except that the parts list starts empty.
- **No times under "Available times"**: wrong district or a Sunday. Pick Beirut, or a later
  day chip.
