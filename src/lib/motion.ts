import {
  FadeInDown,
  ReduceMotion,
  type WithSpringConfig,
  type WithTimingConfig,
  ZoomIn,
} from 'react-native-reanimated';

// The one place the app's motion is defined, so every pressable and every
// card moves the same way. Not design tokens: the design has no motion; these
// are product choices (L3, 2026-11-06). Phones set to reduce motion skip the
// entering animation.

// How far a pressed card or button sinks.
export const PRESS_SCALE = 0.97;

// Quick and slightly springy, settling without a visible wobble.
export const PRESS_SPRING: WithSpringConfig = { damping: 18, stiffness: 320, mass: 0.6 };

// A card's first appearance: a short fade while it rises a few points.
export const CARD_ENTERING = FadeInDown.duration(260).reduceMotion(ReduceMotion.System);

// A confirmed success's check popping into place, with a slight overshoot.
export const SUCCESS_ENTERING = ZoomIn.springify()
  .damping(14)
  .stiffness(220)
  .reduceMotion(ReduceMotion.System);

// The tab bar's pill growing in behind the newly chosen tab while the old one
// fades, as Material's navigation bar does. Instant with reduce motion.
export const TAB_INDICATOR: WithTimingConfig = {
  duration: 200,
  reduceMotion: ReduceMotion.System,
};
