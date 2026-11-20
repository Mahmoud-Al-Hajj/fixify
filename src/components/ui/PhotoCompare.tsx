import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from './Icon';
import type { PhotoSource } from './PhotoViewer';
import { Typography } from './Typography';
import { COMPARE_HINT, COMPARE_HINT_DELAY, COMPARE_HINT_TO } from '@/lib/motion';
import { resolveColor, theme } from '@/theme/theme';

export interface PhotoCompareProps {
  before: PhotoSource;
  after: PhotoSource;
  // What the pair is, read before the split ("Before and after photos").
  accessibilityLabel: string;
}

// The share of the width showing the before photo when the card appears, and
// how far one TalkBack swipe moves the divider.
const START = 0.5;
const STEP = 0.1;

function clamp(value: number): number {
  'worklet';
  return Math.min(1, Math.max(0, value));
}

function splitText(split: number): string {
  const before = Math.round(split * 100);
  return `${before}% before, ${100 - before}% after`;
}

// Two photos of the same spot, one over the other: before on the left of a
// divider, after on its right. Dragging sideways moves the divider; dragging
// up or down still scrolls the page. TalkBack reads it as a slider. Which
// share TalkBack reads is view state only, so it stays here (BA1).
export function PhotoCompare({ before, after, accessibilityLabel }: PhotoCompareProps) {
  const width = useSharedValue(0);
  const split = useSharedValue(START);
  const [spoken, setSpoken] = useState(START);

  // Shows once that the divider moves; a drag cancels it.
  useEffect(() => {
    split.set(
      withDelay(
        COMPARE_HINT_DELAY,
        withSequence(withTiming(COMPARE_HINT_TO, COMPARE_HINT), withTiming(START, COMPARE_HINT)),
      ),
    );
  }, [split]);

  const drag = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-10, 10])
    .onUpdate(({ x }) => {
      if (width.get() > 0) split.set(clamp(x / width.get()));
    })
    .onEnd(() => {
      scheduleOnRN(setSpoken, split.get());
    });

  function onAccessibilityAction({ nativeEvent }: AccessibilityActionEvent): void {
    const by = nativeEvent.actionName === 'increment' ? -STEP : STEP;
    const next = clamp(Math.round((spoken + by) * 10) / 10);
    setSpoken(next);
    split.set(withTiming(next, COMPARE_HINT));
  }

  const clipStyle = useAnimatedStyle(() => ({ width: split.get() * width.get() }));
  const beforeStyle = useAnimatedStyle(() => ({ width: width.get() }));
  const dividerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: split.get() * width.get() - theme.touchTarget / 2 }],
  }));

  return (
    <GestureDetector gesture={drag}>
      <View
        style={styles.frame}
        onLayout={({ nativeEvent }) => width.set(nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: splitText(spoken) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={onAccessibilityAction}>
        <Image source={after} style={styles.fill} contentFit="cover" />
        {/* Absolute from here on: each layer lies over the after photo. */}
        <Animated.View style={[styles.clip, clipStyle]}>
          <Animated.View style={[styles.beforePhoto, beforeStyle]}>
            <Image source={before} style={styles.fill} contentFit="cover" />
          </Animated.View>
        </Animated.View>
        <View style={[styles.label, styles.labelStart]}>
          <Typography variant="labelSmall" color="text.inverse">
            Before
          </Typography>
        </View>
        <View style={[styles.label, styles.labelEnd]}>
          <Typography variant="labelSmall" color="text.inverse">
            After
          </Typography>
        </View>
        <Animated.View style={[styles.divider, dividerStyle]}>
          <View style={styles.line} />
          <View style={styles.handle}>
            <Icon name="swap-horizontal" size="md" color="text.heading" />
          </View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  frame: {
    aspectRatio: theme.photoCompare.aspectRatio,
    borderRadius: theme.radii.sm,
    overflow: 'hidden',
    backgroundColor: resolveColor('surface.subtle'),
  },
  fill: {
    flex: 1,
  },
  clip: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  beforePhoto: {
    flex: 1,
  },
  label: {
    position: 'absolute',
    top: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.sm,
    backgroundColor: resolveColor('surface.overlay'),
  },
  labelStart: {
    left: theme.spacing.sm,
  },
  labelEnd: {
    right: theme.spacing.sm,
  },
  divider: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: theme.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: theme.photoCompare.divider,
    backgroundColor: resolveColor('text.inverse'),
  },
  handle: {
    width: theme.touchTarget,
    height: theme.touchTarget,
    borderRadius: theme.radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: resolveColor('surface.default'),
  },
});
