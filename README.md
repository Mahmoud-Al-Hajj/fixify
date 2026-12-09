# Fixify

The Android app for Fixify, a marketplace that connects customers in Lebanon with local
electricians, plumbers and appliance technicians. CSC 299 capstone, Haigazian University.
React Native (Expo, Expo Router), TypeScript and MobX, talking to the `fixify-server` REST API.
Android only, light theme only.

## Prerequisites

- Node.js 22 and npm.
- The Android SDK with `adb`, and an Android phone (USB debugging on) or an emulator.
- `fixify-server` checked out next to this repo (`../fixify-server`), set up as its README
  describes (MySQL, its `.env`, the schema).

## Configure

Copy `.env.example` to `.env`. It has two variables, each explained in the file:

- `EXPO_PUBLIC_API_URL`: the server's origin. For local work, the dev PC's LAN IP
  (`http://192.168.x.x:3000`), or `http://10.0.2.2:3000` on the emulator.
- `EXPO_PUBLIC_USE_RN_FETCH=1`: required for photo uploads.

`.env.local`, if present, overrides `.env`. After any change, restart Metro with `npx expo start -c`.

## Run

Start the server against the verification database, never the live `fixify` one:

```bash
cd ../fixify-server
DB_NAME=fixify_verify npm run dev
```

The shell variable wins over the server's `.env`, so that file is never edited.

Then, in this repo:

```bash
npm install
npx expo run:android   # first time, or after a native dependency changes: builds the dev client
npm run phone          # day to day: Metro plus the dev client on the USB phone
npm run phone:clean    # the same, with Metro's cache cleared
```

`npm run phone` runs `adb reverse tcp:8081 tcp:8081`, so the phone reaches Metro over USB. Run
it again after a USB reconnect.

## Checks

```bash
npm run typecheck      # tsc --noEmit
npm run lint
npm run format:check   # prettier, src/ only
npm test               # jest: stores and lib logic
npm run automation     # Maestro flows in .maestro/ on the phone; browse-only by default
```

## Project layout

| Folder               | What lives there                                                                                                                                                     |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`           | Expo Router routes, thin files that render a screen. The root layout's `Stack.Protected` picks `(onboarding)`, `(customer)` or `(provider)` from the signed-in user. |
| `src/screens/`       | Screens and their screen-specific pieces, by role (`auth`, `onboarding`, `customer`, `provider`, `shared`), then by feature (`customer/intake`, `shared/jobs`, …).   |
| `src/components/ui/` | Presentational primitives (props only, no stores). Screens build their UI from these.                                                                                |
| `src/stores/`        | One MobX store per domain, grouped by feature (`auth`, `app`, `intake`, `booking`, `jobs`, `provider-jobs`, `provider-profile`). Screens never call the API.         |
| `src/api/`           | One file per server resource, typed to the server's schema. Only these call `lib/apiClient`.                                                                         |
| `src/lib/`           | Plain logic with no MobX: dates, prices, enums, validation, the API client.                                                                                          |
| `src/helpers/`       | Small MobX pieces several stores share, such as `PullState`.                                                                                                         |
| `src/theme/`         | Design tokens: colors, spacing, type, radii. Every style value comes from here.                                                                                      |

## Main flows

**Customer.** Describe a problem with photos and get the AI's read on it, or search by trade.
Choose a district, pick a provider and a time slot, and book. Accept or decline the provider's
quote. Follow the job through its visits and timeline, and review the provider once it's done.
Payment is cash, so the app only shows the job marked paid.

**Provider.** Set trades, callout rates, a district and weekly working hours, and turn accepting
on or off. Read new job briefs, then decline or send a quote. Start and complete the job, revise
the price or add visits when needed, and mark it paid. Read received reviews.

The request lifecycle and the domain model (request, visit, job event, intake session, review)
are in [CLAUDE.md](CLAUDE.md).

## More docs

- [docs/server-contract.md](docs/server-contract.md): how the client uses the API (times,
  prices, errors, refetch rules).
- [docs/decisions.md](docs/decisions.md): decisions taken, and options rejected, with reasons.
- [PROGRESS.md](PROGRESS.md): phases, steps and what is left.
- [CLAUDE.md](CLAUDE.md): the project's rules for code, UI and workflow.
- [docs/demo/demo-script.md](docs/demo/demo-script.md): the demo script and its seed data.
- [docs/README.md](docs/README.md): which docs are current and which are history.
- The database schema: `schema.sql` in the server repo (this repo keeps no copy).
