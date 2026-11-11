# Decisions

Choices already made, with their reasons. Reopen one only with a new reason.

## Libraries

- **React Native Paper: not adopted** (C0-3, 2026-10-17). Its theme is the fixed Material 3
  role and type scale, so our tokens map onto it only partially; every component takes an
  open `style` prop, which our primitives forbid; 5.x is unverified on RN 0.86 and 6.x is an
  alpha with breaking changes. Primitives stay custom. A targeted library for one hard
  component (date picker, bottom sheet) needs its own decision.
- **`@likashefqet/react-native-image-zoom` 4.3.0: adopted** (U10c, 2026-11-07) for the
  full-screen photo viewer (`ui/PhotoViewer`): pinch and double-tap zoom on the UI thread over
  the Reanimated and Gesture Handler already installed. `react-native-awesome-gallery` needs
  Reanimated 3, and `react-native-image-viewing` was last published in 2022.
- **`react-native-keyboard-controller` 1.21.9: adopted** (approved 2026-11-10, installed V16a
  2026-11-11; Expo 57's pinned version). `ui/FormScrollView` is its `KeyboardAwareScrollView`
  and `ui/ChatComposer` its `KeyboardAvoidingView` (V16b); the root layout holds its
  `KeyboardProvider`; screens never import it.
- **`lottie-react-native` 7.3.8: adopted** (approved 2026-11-10, installed V16a 2026-11-11;
  Expo 57's pinned version). Two uses only, AI analysing and booking sent, behind one
  `ui/Animation` (V15); a static frame under reduce motion.
- **Reanimated: in use** (`react-native-reanimated` 4.5.1). `src/lib/motion.ts` (press
  springs, card fade-ins, L3) and the image-zoom viewer depend on it. A design skill
  recommending a different animation library does not override this.
- **Not used:** Tailwind, NativeWind, styled-components, React Native Reusables, Tamagui, any
  UI component library, axios.

## Deliberate catches

The "no empty catch, no swallowed promise" rule has these exceptions only:

- **`OnboardingStore`'s storage catches** (`OnboardingStore.ts:31-39,44-48,53-55`). The
  in-memory state is already correct for the session; a failed write only means onboarding
  may show again on the next launch, and a failed read falls back to showing onboarding. No
  user data is lost and the server isn't involved.
- **`DistrictStore`'s storage catches** (`DistrictStore.ts:47-53,84-87,93-96`). A failed read
  or write means the customer picks a district again; a failed removal on sign-out can leave
  that district pre-selected on the next launch.
- **`FontStore.load`'s catch** (`FontStore.ts:21`). The fonts are bundled assets, so a failed
  load leaves the app in the system font, which the user can't act on; the store records
  `didFail` and the app opens anyway.

## Process

- **Edit with the Edit tool, never with scripts.** A scripted replace corrupted the login
  screen in C0-3.
- **Distinct paths per role.** Two route groups cannot resolve to the same path (Expo Router
  throws on conflicting patterns), so the customer side owns `/`, `/jobs`, `/account`,
  `/district`, `/providers`, `/book`, `/intake` and `/review`, and provider screens use other
  paths.
- **Out of scope by decision**: the list in CLAUDE.md. The map-pin booking address asked for
  on 2026-11-07 would reverse it and sits under Later in PROGRESS.md.
