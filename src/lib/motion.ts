import {
  Easing,
  FadeInDown,
  FadeOut,
  ReduceMotion,
  type WithSpringConfig,
  type WithTimingConfig,
} from 'react-native-reanimated';

// The one place the app's motion is defined, so every pressable and every
// card moves the same way. Not design tokens: the design has no motion; these
// are product choices (L3, 2026-11-06). Phones set to reduce motion skip the
// entering animation.

// How far a pressed card or button sinks.
export const PRESS_SCALE = 0.97;

// Material's fast spatial spring, the one for small components: stiffness
// 1400 at a damping ratio of 0.9 (damping = 0.9 x 2 x sqrt(1400)), so a press
// answers at once and settles without a wobble (V7).
export const PRESS_SPRING: WithSpringConfig = { damping: 67, stiffness: 1400, mass: 1 };

// The map picker's pin rising while the map moves and settling when it stops
// (M1b): the press spring, in place with reduce motion.
export const PIN_LIFT_SPRING: WithSpringConfig = {
  ...PRESS_SPRING,
  reduceMotion: ReduceMotion.System,
};

// The map easing to the customer's location (M1c), in milliseconds: long
// enough to see where it went. MapLibre's camera doesn't follow reduce motion.
export const MAP_FOCUS_DURATION = 600;

// The map picker's hint leaving after the first drag (M1b).
export const HINT_EXIT = FadeOut.duration(200).reduceMotion(ReduceMotion.System);

// A pushed screen comes in from the right on every Android version, instead
// of the platform default, which differs by OS version and theme (V7).
export const STACK_ANIMATION = 'slide_from_right' as const;

// Tabs cross-fade, as Material's fade through between top-level destinations,
// instead of cutting (V7).
export const TAB_ANIMATION = 'fade' as const;

// A card's first appearance: a short fade while it rises a few points.
export const CARD_ENTERING = FadeInDown.duration(260).reduceMotion(ReduceMotion.System);

// A fresh diagnosis's observations entering one after another (RV1): a card's
// fade, each a third of it after the last, so they read as one sequence.
// All at once with reduce motion.
export const REVEAL_STAGGER = 80;
export function revealEntering(index: number) {
  return FadeInDown.duration(260)
    .delay(index * REVEAL_STAGGER)
    .reduceMotion(ReduceMotion.System);
}

// A sheet rising from the bottom edge on M3's emphasized decelerate curve,
// and leaving faster on its emphasized accelerate one (3a, 3b). In place with
// reduce motion.
export const SHEET_OPEN: WithTimingConfig = {
  duration: 300,
  easing: Easing.bezier(0.05, 0.7, 0.1, 1),
  reduceMotion: ReduceMotion.System,
};
export const SHEET_CLOSE: WithTimingConfig = {
  duration: 200,
  easing: Easing.bezier(0.3, 0, 0.8, 0.15),
  reduceMotion: ReduceMotion.System,
};

// A sheet let go past this share of its height, or flicked down faster than
// this (points per second), closes; otherwise it springs back.
export const SHEET_DISMISS_FRACTION = 0.3;
export const SHEET_DISMISS_VELOCITY = 1000;

// A confirmed success (ui/SuccessMark, 5a): the circle springs in with a
// slight overshoot, the check follows a beat later, and a ring spreads from
// it once.
export const SUCCESS_SPRING: WithSpringConfig = { damping: 14, stiffness: 220, mass: 1 };
export const SUCCESS_CHECK_DELAY = 120;
export const SUCCESS_RING: WithTimingConfig = {
  duration: 600,
  easing: Easing.out(Easing.cubic),
};

// The before and after divider shows it moves once, when the card appears:
// after COMPARE_HINT_DELAY it eases to COMPARE_HINT_TO of the width and back
// (BA1). Skipped with reduce motion.
export const COMPARE_HINT_DELAY = 500;
export const COMPARE_HINT_TO = 0.35;
export const COMPARE_HINT: WithTimingConfig = {
  duration: 450,
  easing: Easing.inOut(Easing.cubic),
  reduceMotion: ReduceMotion.System,
};

// One half of a skeleton's pulse, from dim to full and back, for as long as a
// first load takes (V5a). Still, at full, with reduce motion.
export const SKELETON_PULSE: WithTimingConfig = {
  duration: 900,
  reduceMotion: ReduceMotion.System,
};

// The tab bar's pill growing in behind the newly chosen tab while the old one
// fades, as Material's navigation bar does. Instant with reduce motion.
export const TAB_INDICATOR: WithTimingConfig = {
  duration: 200,
  reduceMotion: ReduceMotion.System,
};
