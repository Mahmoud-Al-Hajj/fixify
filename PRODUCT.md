# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

- **Customers in Lebanon** who need a repair, installation, maintenance or inspection at
  home: a leaking sink, a tripped circuit, a dead appliance. Today they find help through
  personal referral, neighbourhood Facebook groups and WhatsApp broadcasts. Their job is to
  get the problem understood, find a trustworthy person for it, agree a time and a price, and
  see the job through.
- **Providers**: independent tradespeople (electricians, plumbers, appliance technicians)
  offering one or more trades in one district. Their job is to read what the customer
  described, quote, show up, finish, get paid in cash, and build a track record they keep.

Design decisions serve these real users first. The product is a university capstone (CSC 299,
Haigazian University), judged by a live demo on 2026-11-13, so every flow must also be
demonstrable end to end on a phone.

## Product Purpose

Fixify is a searchable marketplace with a reputation system, replacing the word-of-mouth
market for local trades. Customers stop calling people one after another. They get a
diagnosis, a shortlist of providers in that trade and district, and a booked visit.
Providers get demand from outside their referral network and a rating history they own.

Success for the MVP: a tested, demonstrable app in which a customer can describe a problem,
get a diagnosis, book, track and review, and a provider can do their side of the job.

## Positioning

- **Reviews cannot be faked.** Every review is tied to a request that reached `completed`,
  at most one per request, and the database enforces it. A rating means real, finished work.
- **AI intake that triages before anyone is booked.** The customer's text and photos produce
  one structured diagnosis: suspected problem, confidence, explanation and suggested trade.
  It is always a proposal. The customer confirms it, and confidence is shown.
- **A job model that handles real-world mess.** A request has many visits, a quote that can
  be revised mid-job, and an append-only event record.

## Operating Context

- Used on Android phones, light theme, portrait, in English.
- Customers use it at home, often while looking at the problem, so photos come straight from
  the camera.
- Providers use it between jobs to read job briefs, quote and update status.
- Contact with the provider is a Call button that opens the phone dialer. Prices are agreed
  in the app and paid in cash.
- Every time is a Beirut wall-clock time. There is no push: screens refresh when opened and
  on pull-to-refresh.

## Capabilities and Constraints

Authoritative detail lives in `CLAUDE.md` (domain model, lifecycle, server contract,
out-of-scope list) and `docs/archive/Fixify-project.md`. The essentials:

- Two roles in one app: customer and provider, chosen by the server's `user.isProvider`.
- Request lifecycle: `pending → scheduled → in_progress → completed`, with `rejected` and
  `cancelled` exits. Quote state (`none → proposed → accepted | declined`) is separate
  from job status. There is no "quoted" status.
- Terminology: **trade** in UI copy, `category` in code and API.
- Out of scope, never to be designed or suggested: maps, location or distance; "en route";
  earnings; OTP/SMS; provider verification; payments, cards or wallets; chat; real-time
  updates; admin; customer-declared availability.
- Stack is fixed: Expo / React Native, TypeScript, MobX, custom primitives in
  `src/components/ui/`, `StyleSheet` styling with tokens from `src/theme/theme.ts`. No UI
  libraries.
- English only. No Arabic or RTL is planned.

## Brand Commitments

- Name: **Fixify**. Logo: `assets/images/Fixify.png` (also `../fixify-design/Logo.png`).
- Customer-side design frames in `../fixify-design/`: Home, Signup + Onboarding, Tasker
  list, Tasker's Profile, Sample Booking Process, Scheduled appointments with tasker, Final
  payment. Provider screens have no frames and borrow the customer look (see the `fixify-ui`
  skill).
- AI copy never states a suggestion as settled fact.

## Evidence on Hand

- Onboarding illustrations `assets/images/Onboarding_image_1..3.png`, home banner
  `assets/images/home-banner.png`.
- The capstone proposal (`docs/archive/Capstone_Proposal_mahmoudalhajj.md`) and the project
  specification (`docs/archive/Fixify-project.md`), both from before implementation.
- No real customers, providers, reviews, testimonials, ratings, usage numbers or prices exist.
  None may be invented. Copy comes from the design or from server data.

## Product Principles

1. **Trust over volume.** Anything shown as reputation must trace back to a completed job.
2. **The AI proposes, the person confirms.** Show confidence, and keep the customer's own
   words and a manual path visible.
3. **The server owns the state.** Show what the server confirmed, never a hopeful guess. A
   spinner beats a status that reverts.
4. **Scope discipline over feature count.** A working end-to-end path with plain UI beats a
   polished fragment.
5. **Demonstrable on a phone.** Every flow must be one Mahmoud can tap through live.

## Accessibility & Inclusion

- Text meets WCAG 2.x AA contrast: 4.5:1 for body text, 3:1 for large text and essential UI
  graphics.
- Every touchable has `accessibilityLabel` and `accessibilityRole`. Touch targets are at
  least 44 pt.
