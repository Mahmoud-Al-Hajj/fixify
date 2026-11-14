import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from './Icon';
import { SUCCESS_CHECK_DELAY, SUCCESS_RING, SUCCESS_SPRING } from '@/lib/motion';
import { theme } from '@/theme/theme';

export interface SuccessMarkProps {
  // Read out by TalkBack when the mark appears, e.g. "Request sent".
  announcement: string;
}

// How far the ring spreads past the circle before it is gone.
const RING_SPREAD = 0.6;

// A confirmed success, shown only once the server has answered: a tinted
// circle lands, its check follows, and a ring spreads from it once
// (approved 2026-11-14, step 5a). The screen changes in place, so the
// success is also announced to screen readers (WCAG 4.1.3). With reduce
// motion it is simply there, without the ring.
export function SuccessMark({ announcement }: SuccessMarkProps) {
  const reduceMotion = useReducedMotion();
  const circle = useSharedValue(reduceMotion ? 1 : 0);
  const check = useSharedValue(reduceMotion ? 1 : 0);
  // 0 before the ring starts, 1 once it has spread and gone.
  const ring = useSharedValue(0);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(announcement);
    if (reduceMotion) return;
    circle.set(withSpring(1, SUCCESS_SPRING));
    check.set(withDelay(SUCCESS_CHECK_DELAY, withSpring(1, SUCCESS_SPRING)));
    ring.set(withDelay(SUCCESS_CHECK_DELAY, withTiming(1, SUCCESS_RING)));
  }, [announcement, reduceMotion, circle, check, ring]);

  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: circle.get() }] }));
  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: check.get() }] }));
  const ringStyle = useAnimatedStyle(() => {
    const progress = ring.get();
    return {
      opacity: progress === 0 ? 0 : 1 - progress,
      transform: [{ scale: 1 + RING_SPREAD * progress }],
    };
  });

  return (
    <View style={styles.mark} accessible={false} importantForAccessibility="no-hide-descendants">
      {/* Absolute: the ring and the circle lie under the check. */}
      <Animated.View style={[styles.disc, ringStyle]} />
      <Animated.View style={[styles.disc, circleStyle]} />
      <Animated.View style={checkStyle}>
        <Icon name="checkmark" size="xl" color="secondary.dark" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    alignSelf: 'center',
    width: theme.avatarSizes.lg,
    height: theme.avatarSizes.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disc: {
    ...StyleSheet.absoluteFill,
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.secondary.tint,
  },
});
