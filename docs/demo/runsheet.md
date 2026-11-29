# Fixify run sheet (~20 min). Source: DEMO_FLOW.md, cuts 1–6 applied

**C** = Nour (`nour@demo.fixify`), **P** = Karim (`karim.mansour@demo.fixify`). Password `Demo1234!`.
**Switch** = Account → Log out → confirm → Log in link → email → password (~30 s). Then pull down if the cue is missing.
**Never tap an action twice.** A 409 means the first one landed.

## Before
- [ ] Weekday, demo starts 08:00–12:30 (afternoon works, with no "Today" header). No login practice in the 15 min before.
- [ ] T−60: AI warm-up as Rana, both passes in one session: the short text only → Get diagnosis → Add more detail: full text, same two photos, same order → Diagnose again → don't book → log out. (Rehearsal must confirm pass 1 comes back medium or low; if it returns high, reword the short text and re-test. If pass 2 is not higher, say so honestly or drop 1b.)
- [ ] Camera: grant its permission once, by hand, in a rehearsal (the chip asks the first time). The camera is only opened and backed out of; the photos come from the gallery. Rehearse the Back out once: confirm the chat is unchanged and no error shows.
- [ ] Do Not Disturb, `scrcpy -w`, signed in as Nour on Home, problem text in the laptop clipboard.
- [ ] Gallery newest first: `socket-wide`, `socket-close`, `before`, `after`.
- [ ] Don't tap: Call, Directions, the map locate button.

## C: Nour (≈ 7 min)
| # | Do | Say |
|---|---|---|
| 0 | Home, then Jobs tab (empty) | "She just moved to Beirut and knows nobody to call." |
| 1a | Ask Fixify AI → type only `Something is wrong with the socket in my kitchen.` (no photo) → Send → **Get diagnosis** (≈ 20 s) | "She just says something is wrong. The server sends it to Gemini; the phone polls until it's ready." |
| 1b | Low/medium read: point at the confidence line, the AI's ask ("Can you send a close-up or tell me more?"), the two chips, and no parts list. Also **Diagnose again** is off with the hint "Send a photo or more detail…" | "It says how sure it is, and asks instead of guessing. It hides parts it can't see." |
| 1c | Tap **Add a close-up** → the camera opens (permission already granted) → press Back out of it → composer gallery icon → pick `socket-wide` and `socket-close` → Ctrl+V the full text → Send → **Diagnose again** (≈ 20 s) | "The AI asked for a close-up. She can shoot one right there, or use one she already has. More detail makes it surer. Attempts are capped at 3 per session." |
| 2 | On the new card: higher confidence, safety note, **See in photo** (box on the scorch mark), parts | "Labelled a suggestion. It shows where it looked." |
| 2b | **Share diagnosis** → sheet with the preview card; point at **Include your photo** (off: "It shows the inside of your home"). **Close the sheet before the Android chooser opens** (it lists your contacts). Don't tap **Share** | "In Lebanon people forward this on WhatsApp before calling anyone. Her photo stays out unless she opts in." |
| 3 | **Find providers** → Lowest price → Soonest available → **Karim** | "No AI here: SQL, ranked by rating, then soonest." |
| 4 | Today's first time → Request this time → **Send request** with the address empty (error) | "Every input is validated, here and on the server." |
| 5 | Address `Mar Mikhael, Armenia Street, Bldg 18, 2nd floor` → Pin → drag → Use this location → Directions `Green door next to the bakery, ring Haddad` → Send → See your job | "The pin is for his directions only. Nothing claims success until the server's 201." |

## Switch → P: Karim (≈ 4 min)
Cue: "To do 1", blue **New request**, bell dot.
| # | Do | Say |
|---|---|---|
| 6 | Bell → Mark all as read → back → open the job, scroll: Where, problem, AI diagnosis, customer photos | "The feed is the job's event log. He gets a brief before he calls." |
| 7 | **Edit parts list** → change a quantity → Add `Wall socket 16A` → Save parts | "The AI suggests; the electrician owns the final list." |
| 8 | **Send a quote** → `0` (error) → `35` → Send quote | "Prices are decimal strings end to end. Now the slot is held for her." |
| 8c | **Account** → switch **Accepting new jobs** off ("Saving…", switch disabled) → **Jobs** tab: "Not accepting new jobs. Customers can't book you right now." → back → switch **on** → open **Trades and rates** and **Working hours**, look, Back. **Never Save** | "Every toggle waits for the server; a switch that flips back would be worse than a spinner. Weekly hours are all the provider sets; the slots are derived." |

## Switch → C (≈ 3 min)
Cue: Jobs badge **1**, blue "Review the quote of $35.00".
| # | Do | Say |
|---|---|---|
| 8b | On Home, point at the red **1** on the Jobs tab and the blue "Needs you" card | "The app answers one question first: is anything waiting on me? For TalkBack the tab reads 'Jobs, 1 need you', since the badge isn't read out." (Say it; don't turn TalkBack on: it changes the touch gestures mid-demo.) |
| 9 | Bell → quote row → **Accept** → Done | "A 409 here would mean the slot went (explain; don't stage it)." |
| 10 | Visits → **Add to calendar** → Back | "One tap, no calendar permission." |
| 11 | **Cancel this job** → read the 3-button dialog → **Propose a new time** → a later time today → Propose | "Cancelling is always allowed, but it steers her to the cheaper fix." |
| 11b | Home → Electrician → **Karim** → tap the time marked **"· Your booking"** → warning "You already have a booking at this time." + **Open that booking** (don't book) | "She can't double-book herself: the server refuses it, and the app warns before she tries." |

## Switch → P (≈ 3 min)
Cue: **Review the new time** (Up-next card if the visit is today).
| # | Do | Say |
|---|---|---|
| 12 | **Accept new time** → **Start job** → Add before → `before.jpg` | "Every footer button is one server-validated transition." |
| 12b | **Add a follow-up visit** → a time later today (or tomorrow morning, under 24 h) → **Book this visit** → Visits: one **Done**, one **Scheduled**. Do it while Karim is accepting | "Real jobs aren't one visit: the part may need ordering. Booking this finishes the current visit." |
| 13 | **Revise the price** → `55` → reason `The back box is burnt too and has to be replaced, plus a new 16A breaker.` → Send | "A rise needs a reason she sees before agreeing." |

## Switch → C (≈ 1.5 min)
Cue: **Review the new price of $55.00**.
| # | Do | Say |
|---|---|---|
| 14 | Bell feed → price row → read reason → **Accept** → Done | "Declining keeps $35. Nothing is final until the server says so." |

## Switch → P (≈ 2 min)
| # | Do | Say |
|---|---|---|
| 15 | **Start next visit** (the follow-up) → Add after → `after.jpg` (compare slider) → **Mark as complete** → **Mark as paid (cash)** | "No card details anywhere: the app records that cash changed hands." |

## Switch → C (≈ 1.5 min)
| # | Do | Say |
|---|---|---|
| 16 | Jobs → Past → job: record, drag the before/after divider → Timeline | "Same events as the feed, never edited." |
| 17 | **Leave a review** → Send with no stars (error) → 5 stars → `Found the burnt back box straight away and explained the new price before changing it.` → Send | "The database refuses a review on an uncompleted job, or a second one." |
| 18 | Home → Electrician → Karim: ★ 5.0 · 1 review | "That's word of mouth, now searchable. Back to the slides." |

## Timing and cut order
Estimated ≈ 24:45 with everything (about 4:45 over 20:00). Run over on purpose for the first rehearsal, then cut by the clock. Cut in this order: 8c settings tour (60 s), 11b clash (30 s), 3's sorts (15 s), 10 calendar (20 s), 2b share sheet (25 s), 12b follow-up (50 s; also drop "Start next visit" in 15). Keep the AI two-pass, camera and Jobs badge beats.

Risks: 8c writes to Karim's live profile, so switch **Accepting** back on before leaving. A paused Karim can't add a follow-up (known gap). A follow-up booked more than 24 h out can't be started. Nothing here has been run on the phone.

## If it goes wrong
- **Gemini slow (> 25 s):** keep talking; it gives up at 45 s. **Failed:** don't retry. Say "designed failure path" → Choose the trade → Electrician → continue at step 3.
- **Network:** switch to mobile data → Retry or pull down.
- **Stale screen:** pull down. **"This job changed":** designed 409; read the new state.
- **Map grey:** Retry once, then send without a pin (it's optional).
- **429 on login:** the budget is spent; carry on with the slides.
- **No slots:** wrong day or hours; pick a later day chip.
- **Start refused "booked for…":** booked too far out; Propose a new time for today.
