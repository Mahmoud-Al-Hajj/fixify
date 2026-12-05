# Fixify run sheet (~25 min)

The same script as the defense guide, §13 (docs/defense-guide.md). Change both together.

Shows everything: the voice note, the AI, booking, the quote, the open and the closed cancel window, a reschedule, a revised price, completion, the review, and a return visit. About 25 minutes with everything; the cut order is at the end.

**C** = Nour, customer, `nour@demo.fixify`. **P** = Karim, electrician, `karim.mansour@demo.fixify`. Password `Demo1234!` for both.

**Switching** = Account → Log out → confirm → Log in → email → password (about 30 s). **After every switch, pull down.** Screens don't update by themselves.

**Never tap an action twice.** A 409 means the first tap landed.

## The timing rules that shape the demo

- New times start **at least 2 h from now**. The cancel window closes **3 h** before the visit. So **a job booked at the earliest time is inside its window as soon as it's accepted**.
  - For the main job, pick a time **at least 4 h ahead**. Its window is open, so Propose a new time works.
  - To show the closed window, use a second job staged that morning at Karim's earliest time.
- The provider can't start a visit more than 24 h early, so book the main job **today**.
- A return visit is offered only within 24 h of the job being **completed**. The main job completes during the demo, so the offer appears right after.
- A customer can't have two overlapping bookings. The staged job takes one of Karim's times, so pick a different one for the main job.

## Before you go in

**The day before:**

- [ ] A weekday (Karim works Mon–Fri 08:00–17:00, Sat 09:00–13:00, never Sunday). Start the demo by about 12:30, so a time 4 h later still fits his hours.
- [ ] Grant the **microphone** and **camera** permissions once by hand, on Nour's phone.
- [ ] Rehearse the voice note in a quiet room and check what Gemini answers. If it doesn't land the trade, reword it and try again.
- [ ] Gallery, newest first: `socket-wide`, `socket-close`, `before`, `after`.

**The morning of:**

- [ ] **Stage the "too late to cancel" job, 1–2 hours before you go in.** As Nour: Home → Electrician → Karim → the **earliest** time → Request this time → address → Send request. As Karim: open it → Send a quote → `30` → Send quote. As Nour: Accept → Done.
  - At defense time its visit is under 3 h away. Check that the job shows "It's too late to cancel without a reason (closed at …)".
  - If it still says "You can cancel until …", you staged it too early. Explain it from the hint, or stage it closer.
- [ ] AI warm-up, as in rehearsal: one throwaway diagnosis as another account (Rana), then log out.
- [ ] Do Not Disturb on. scrcpy running. Nour signed in, on Home.
- [ ] Don't tap: Call, Directions, Share's Android chooser (it lists your contacts).

## The script

**C: Nour (about 8 min)**

| # | Do | Say |
|---|---|---|
| 1 | Home → Jobs tab (one booked job: the staged one) → back to Home | "Nour just moved to Beirut and doesn't know anyone to call." |
| 2 | **Ask Fixify AI** → tap **Record a voice note** → speak for about 8 s, in Lebanese Arabic: *"Fi shi ghalat bil priz bil matbakh, kel ma hott el kettle byitla3 sharara"* ("something's wrong with the kitchen socket, every time I plug in the kettle it sparks") → **Stop recording** → play the draft → **Send** | "She speaks the way she would on WhatsApp. The phone records at most 60 s, and the server reads the real length from the file itself, so a modified app can't send more." |
| 3 | **Get diagnosis** ("Reading your voice note", about 20 s). Point at the confidence line and the AI's ask for a close-up | "The audio itself goes to Gemini, in the one AI call, with no transcription step. It says how sure it is and asks instead of guessing." |
| 4 | **Add a close-up** → the camera opens → press Back → **Add photos** → Choose from gallery → `socket-wide`, `socket-close` → **Send** → **Diagnose again** (about 20 s) | "More detail makes it surer. Three attempts and three voice notes per problem, so one chat can't run up the AI bill." |
| 5 | On the new card: the safety note, **See in photo** (the box on the scorch mark), the parts | "It's labelled a suggestion, and it shows where it looked." |
| 6 | **Find providers** → Lowest price → Soonest available → **Karim** | "No AI here. It's SQL, with a fixed sort I can explain." |
| 7 | A time **at least 4 h from now** → **Request this time** → **Send request** with the address empty (error) → address `Mar Mikhael, Armenia Street, Bldg 18, 2nd floor` → pin → Use this location → directions `Green door next to the bakery` → **Send request** → See your job | "Every input is validated, here and on the server. Nothing says 'sent' until the server's 201." |

**Switch → P: Karim (about 3 min)**

| # | Do | Say |
|---|---|---|
| 8 | Bell → open the new job → **The problem** reads "Voice note (0:08)" → scroll to **From the customer** → **play** her voice note → the photos, the AI diagnosis | "Karim hears her own words. Only she and the provider she booked can fetch that clip." |
| 9 | **Edit parts list** → add `Wall socket 16A` → **Save parts** | "The AI suggests; the electrician owns the final list." |
| 10 | **Send a quote** → `0` (error) → `35` → **Send quote** | "Prices are exact decimal strings end to end. Sending the quote now holds this time for her." |

**Switch → C (about 4 min)**

| # | Do | Say |
|---|---|---|
| 11 | Jobs badge → the job → **Accept** → Done. Under **Cancel this job**, point at **"You can cancel until {time}."** | "Three hours before the visit, cancelling without a reason closes. The server sends that time with the job. The app has no 3 written anywhere in it." |
| 12 | **Cancel this job** → the Cancel job screen: four reasons → **Propose a new time instead** → a later time today → Propose | "Cancelling asks why, and offers the gentler fix first." |
| 13 | **The closed window.** Jobs → the **staged job** → read the hint: "It's too late to cancel without a reason (closed at …). Call Karim, or choose Other and say why." Point out that **Propose a new time is gone** | "This one is less than three hours away." |
| 14 | **Cancel this job** → only **Other** is offered: tap it → **Cancel job** with the note empty (error "Say why in a few words.") → note `Water cut in the building today, can't have work done` → **Cancel job** → Timeline: **"Cancelled late · …"** | "Emergencies happen, so she can still cancel, but only by writing why, and it's marked late on both sides. If her phone's clock were wrong, the server would refuse it and the app would show why." |

**Switch → P (about 3 min)**

| # | Do | Say |
|---|---|---|
| 15 | The job: **Accept new time** → **Start job** (confirm Start now) → **Add before** → `before.jpg` | "Every button is one server-checked move with its event." |
| 16 | **Revise the price** → `55` → reason `The back box is burnt too and has to be replaced, plus a new 16A breaker.` → Send | "A price rise mid-job needs a reason she sees before agreeing." |

**Switch → C (about 1 min)**

| # | Do | Say |
|---|---|---|
| 17 | Bell → the price row → read the reason → **Accept** | "Declining would keep $35. Nothing is final until the server says so." |

**Switch → P (about 1.5 min)**

| # | Do | Say |
|---|---|---|
| 18 | **Add after** → `after.jpg` → **Mark as complete** → **Mark as paid (cash)** | "No card details anywhere. The app records that cash changed hands." |

**Switch → C (about 4 min)**

| # | Do | Say |
|---|---|---|
| 19 | Jobs → Past → the job: drag the before/after divider → Timeline | "Same events as the notifications, never edited." |
| 20 | **Leave a review** → send with no stars (error) → 5 stars → `Found the burnt back box straight away and explained the new price first.` → Send | "The database refuses a review on an unfinished job, or a second one." |
| 21 | **Return visit.** Home → Electrician → Karim → a time → **Request this time**. The form asks **"Is this about the Electrician job Karim finished on {when}?"** → Send without answering (error: "Answer the question above") → **Yes** → read: "Karim will be asked to do it for free or for less than $55.00." → address → **Send request** | "That evening it sparks again. Within 24 hours of a finished job with the same provider and trade, she can ask him back. The server re-checks the 24 hours when she sends it." |

**Switch → P (about 1.5 min)**

| # | Do | Say |
|---|---|---|
| 22 | The new card says **Return visit**. Open it: "Nour asks you to come back: the earlier job wasn't right. Quote it free or below $55.00." → **Send a quote** → **Lower price** → `60` → error "Enter less than $55.00" → **Free** → Send quote | "The cap is checked on the server too, and it never expires. He could also decline, but only with a reason she'll see." |

**Switch → C (about 1 min)**

| # | Do | Say |
|---|---|---|
| 23 | The job → accept the **Free** quote → Done. Home → Electrician → Karim: **★ 5.0 · 1 review** | "That's word of mouth, made searchable, with the provider standing behind the work. Back to the slides." |

## Timing and cuts

About 25 minutes with everything. Rehearse it in full once, then cut by the clock, in this order:

1. Step 6's sort chips (15 s).
2. Step 19's divider and timeline (30 s).
3. Step 20's empty-stars error (15 s).
4. Step 12's propose. Then step 15 starts the job directly, with no Accept new time (60 s).
5. Steps 16–17, the revised price (2 min). Step 22's cap is then "less than $35.00".

**Never cut** 2–4 (voice), 11 and 13–14 (the window), 21–22 (the return visit).

## If something goes wrong

| What happens | What to do and say |
|---|---|
| Gemini is slow (over 25 s) | Keep talking about the race to the second model; it settles by 45 s |
| The diagnosis fails | "This is the designed path: the AI is optional." → Choose the trade → Electrician → carry on at step 6 |
| The voice note is misheard or the room is loud | Type the same sentence instead: "a voice note goes into the same call" |
| The microphone is refused | "Allow the microphone in Settings…" → Open settings. Grant it the day before so this never shows |
| No return question at step 21 | The job didn't complete (check step 18), or the trade or provider differs |
| The staged job still shows "You can cancel until …" | Staged too early. Read the hint aloud and explain the window (guide §4.6) |
| "This time was just taken" / a 409 anywhere | "That's the concurrency guard." Pull down, read the new state, pick another time |
| "You already have a booking at this time" | The staged job's time. Pick another |
| Start refused, "booked for…" | Booked more than 24 h out: Propose a new time for today |
| No times listed | Wrong weekday or too late in the day: pick a later day chip |
| Network drops | Switch to mobile data → pull down |
