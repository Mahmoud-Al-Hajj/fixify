# UI pass 2 "your move": research (2026-11-10)

Approved 2026-11-10, all recommendations taken. The steps (V0–V6b) and their status are in
`PROGRESS.md` "UI pass 2". File:line references are as of `cbd86d8`.

## Current UI

1. Tokens: one brand blue (#006BAA), green secondary, grays, Inter; 22 type variants with duplicates (heading4 = heading5 = 19) — src/theme/theme.ts:83-103.
2. Surfaces: every group is the same white flat card with the same lg shadow on the gray page (src/components/ui/Card.tsx `flat`); no hierarchy between cards.
3. Status: three tones only (src/lib/jobStatus.ts:31-33 ACTIVE / COMPLETED / ENDED). "Quote to review" (needs you) is the same green as "Waiting for a quote" (doesn't).
4. Band fills primary.tint 1.11:1, secondary.tint 1.05:1 against white: on a white card the band reads as coloured text only.
5. JobCard (src/screens/shared/JobCard.tsx): five equal-weight lines, no price, no "what to do".
6. Customer Home: hero, banner, trade grid; nothing about the user's jobs (CustomerHomeScreen.tsx comment: upcoming-task card "not built yet").
7. Provider Home: HeaderBand over 4 SegmentTabs and a list; no summary of today.
8. Loading: 26 first-load Spinner states; no skeletons.
9. Navigation: PillTabBar has no badge; the only waiting signal is the bell dot on Home.
10. Copy: sentence case everywhere except onboarding, login and two profile headings.

## Part A — the five decisions

### A1 textMuted.subtle (#707D85)

- Sources: WCAG 1.4.3 Understanding https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html (placeholder text is covered, 4.5:1); WCAG 1.4.11 Understanding https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html (icons 3:1); M3 colour roles https://m3.material.io/styles/color/roles (on-surface-variant for low-emphasis text).
- Uses: text (needs 4.5:1, fails at 4.23 on white / 3.94 on surface.background): TextInput.tsx:68 and ChatComposer.tsx:148 placeholders, Link `muted` ("Skip", OnboardingSlideScreen.tsx:37). Icons (need 3:1, pass): ListRow.tsx:42, MetaRow.tsx:19, ProviderJobScreen.tsx:308.
- Decision: textMuted.subtle → #67737B (4.87:1 white, 4.53:1 surface.background; textMuted.default is 6.64:1). UI-only, token value.

### A2 "Your turn" colour

- Sources: M3 colour roles (above); NN/g indicators https://www.nngroup.com/articles/indicators-validations-notifications/ (cue next to the item, never colour alone).
- Decision: a fourth tone ACTION = { color: 'text.inverse', background: 'primary.default' } (5.70:1), existing tokens only. Status wording stays the non-colour cue. Needs lib `isYourTurn(job, role)`, also used by JobsStore ordering (matchesFirst, JobsStore.ts:100-125).
- Your-turn statuses: customer "Quote to review", "New price to review"; provider "New request", "Quote declined". Urgent stays sorted first only, not a separate your-turn state.

### A3 Tab badge

- Sources: M3 badges https://m3.material.io/components/badges/guidelines (small dot / large count, ≤4 chars, top-right of icon, hide when destination selected); NN/g indicators (passive cues are easy to miss).
- Decision: count on the Jobs tab = your-turn jobs; hidden while Jobs is open, back when leaving if anything is still your turn. Tokens badge.dot 6, badge.count 16 (unverified: from search summaries of the M3 spec, not the spec page itself); colour status.error with text.inverse (4.98:1); cap "99+". PillTabBar `badge?: number`; jobs load on Home focus.

### A4 Sentence case

- Sources: M3 style guide https://m3.material.io/foundations/content-design/style-guide ; Google developer style guide https://developers.google.com/style/capitalization
- Rule: sentence case for all UI text; proper nouns and "Fixify" keep capitals.
- Strings: src/app/(onboarding)/step-1.tsx:12 "Find Trusted Experts"; step-1.tsx:13 "Finding the Most Experienced and Trusted People to Help You"; step-2.tsx:12 "Schedule Your Way"; step-3.tsx:8 "Stay Connected"; step-3.tsx:12 "Get Started"; src/screens/auth/LoginScreen.tsx:45 "Continue with Email"; src/screens/customer/ProviderProfileScreen.tsx:209 "Customer Ratings", :217 "Customer Reviews". Case only, no rewording.

### A5 Per-day hours

- Sources: Google Business Profile hours https://support.google.com/business/answer/15300403?hl=en (each day ticked with its own times; a break is two entries); NN/g progressive disclosure https://www.nngroup.com/articles/progressive-disclosure/
- Decision: SwitchRow "Same hours every day" (on = today's screen); off shows a ListGroup of 7 ListRows ("Mon · 9:00–17:00" / "Closed"), each opening /hours-time for that day. Ends "mixed hours replaced on save". WorkingHoursFormStore becomes per-day (logic).

## Part B — big changes

- B1 "Your move" system (absorbs A2, A3): your-turn cards get the ACTION band and one action line; Jobs tab count; NextStepCard in the ACTION tone on your turn. Refs: M3 badges, M3 colour roles, NN/g indicators. Booking-app "action required" examples: unverified (no linkable source). M, low risk, UI + small logic, no server.
- B2 Home shows what's next: customer "Up next" card (next visit or "Needs you"), banner only when empty; provider HeaderBand subtitle "Today: 2 visits · 1 request to answer". ListedRequest.nextVisit has the data. Ref: NN/g top tasks (Vanguard) https://www.nngroup.com/articles/vanguard-mobile-app/?lm=top-tasks&pt=article . M, low–med risk, logic.
- B3 Skeleton loading: ui/Skeleton (surface.subtle, radius tokens, static or reanimated pulse, still under reduce motion; no library). Ref: NN/g Skeleton Screens 101 https://www.nngroup.com/articles/skeleton-screens/ . M–L, low risk, UI-only.
- Not proposed: type-scale consolidation (Later).
- No native module needed anywhere.
