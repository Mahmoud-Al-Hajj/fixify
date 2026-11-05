# Progress

Where the project stands. Rules: CLAUDE.md "Progress tracking". If this file disagrees with
`git log`, git wins.

**Deadline:** demo on 2026-11-06. The demo covers C1-1 … C1-6 and D's smoke run and clean live
data; everything else is under **After the demo**.

## Phases

| Phase | Done when | Status |
|---|---|---|
| S  | Server API complete | done — `fixify-server` `dev` at `04b8b07`; deployed on an Oracle VM behind Caddy, `https://fixify-api.duckdns.org` (`Fixify-deploy.md`) |
| C0 | Auth + app shell | done — last step C0-4 `09686af` |
| C1 | A customer can describe a problem, get a diagnosis, book, track, and review, with the provider driven by API calls on `fixify_verify` | in progress — C1-1 … C1-6 committed; C1-7 … C1-9 after the demo |
| C2 | A provider can do their side in the app: working hours, quote, start/complete, mark paid, ratings | after the demo |
| C3 | Job timeline + notification centre | after the demo |
| D  | Before the demo: `npm run smoke` passes on the server, live `fixify` clean | in progress — production server up on HTTPS; smoke run and clean live `fixify` not done |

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
| C1-6a analysis polling + diagnosis card | done — verified over the API on `fixify_verify`; phone check pending | `3b2bba5` |
| C1-6b trade choice, Find providers, booking with `intakeSessionId` | done; phone check pending | `cc8ad35` |

Outside the numbered steps: K1, the keyboard offset for form screens under a header, `1474ce8`;
production API URL, `EXPO_PUBLIC_USE_RN_FETCH` and the phone scripts, with the HTTPS deploy
runbook in `Fixify-deploy.md`, `6d42cef`.

## UI pass (approved 2026-11-05, outside the numbered steps)

The customer screens restyled to the Figma frames, one commit each.

| Step | Status | Commit |
|---|---|---|
| U1a Home: header band, banner, 3-column trades grid with icons (node 32:5579) | done | `0759281` |
| U1b pill tab bar: round icon buttons, no labels, no blur (node 32:5579) | done | `16c21cb` |
| U2a provider list: initials avatar, flat cards on the gray page (node 24:3300) | done | `ca08f54` |
| U2b profile: header card, rating summary, review cards, fixed Book bar (node 24:6002) | done | this commit |
| U3 booking summary and order confirmation | not started | — |

### Step definitions

- **C1-6 — AI flow.** Analysis polling → diagnosis: the customer edits only the trade, confirms
  urgency at booking, and there are no tags. Matching reuses the C1-2 provider list with the
  diagnosed trade and duration. Booking from the session. A failed analysis or a null category
  leads to the trade picker.
  - C1-6a: analysis + diagnosis card.
  - C1-6b: trade choice, Find providers, booking with `intakeSessionId`.

## After the demo

- **C1-7 — My jobs + job screen.** Adds the Jobs tab. The job screen shows status and visits;
  quote accept/decline with the T4 409 path; cancel; call; "Paid".
- **C1-8 — Reschedule + Add to calendar.** Needs `expo-calendar`: ask before installing.
- **C1-9 — Review.**
- **C2 — Provider side in the app:** working hours, quote, start/complete, mark paid, ratings.
  Steps defined when C1 is done.
- **C3 — Job timeline + notification centre.** Steps defined when C2 is done.
- **D, the rest:** release APK (the production API is HTTPS, so no cleartext setting), app
  icon, onboarding step-3 image without chat bubbles.

## Later

- The provider's before/after job photos: the server has no endpoint for them (CLAUDE.md
  "The domain model", Intake session).

Items rejected for good are in CLAUDE.md "Explicitly out of scope" and are not repeated here.
