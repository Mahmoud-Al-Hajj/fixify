// The one haptics wrapper (UI pass 3, HX). A single effect, Android's CONFIRM,
// for the five moments the server has just confirmed: a quote accepted, a job
// completed, a job marked paid, a diagnosis arrived, a booking sent (RV1).
// Nothing on taps, chips or
// scrolling ("less is more", Android's haptics principles).
//
// expo-haptics is loaded on the first call, not imported at the top: it looks
// up its native module when loaded, and a build made before it was added
// would otherwise fail on start. Fire and forget: a phone or build that can't
// vibrate loses nothing (docs/decisions.md, "Deliberate catches").
export function confirmHaptic(): void {
  import('expo-haptics')
    .then(({ AndroidHaptics, performAndroidHapticsAsync }) =>
      performAndroidHapticsAsync(AndroidHaptics.Confirm),
    )
    .catch(() => undefined);
}
