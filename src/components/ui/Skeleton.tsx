import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { SKELETON_PULSE } from '@/lib/motion';
import { theme } from '@/theme/theme';
import type { FontSizeToken } from '@/theme/types';
import type { AvatarSize } from './Avatar';

export type SkeletonWidth = 'full' | 'long' | 'short';

export type SkeletonProps =
  // A line of text: as tall as the variant's letters, inside its line height.
  // Centred where the text it stands for is.
  | { shape: 'line'; variant: FontSizeToken; width: SkeletonWidth; align?: 'left' | 'center' }
  // An avatar or an icon badge.
  | { shape: 'circle'; size: AvatarSize }
  // A chip's footprint, touchTarget high: 'short' and 'long' a Chip's pill,
  // 'day' a DayChip's square (4a).
  | { shape: 'chip'; width: 'short' | 'long' | 'day' }
  // A chat bubble's footprint, two body lines tall, on its sender's side (4b).
  | { shape: 'bubble'; width: 'short' | 'long'; side: 'start' | 'end' }
  // A photo's 4:3 frame, the full width (SH2).
  | { shape: 'photo' };

// A ChatBubble holding two lines of body text.
const BUBBLE_HEIGHT = 2 * theme.lineHeights.body + 2 * theme.spacing.sm;

// A gray stand-in for content still loading, in the shape of what will replace
// it. It pulses (lib/motion) and says nothing to a screen reader: the group it
// sits in carries the label.
export function Skeleton(props: SkeletonProps) {
  const opacity = useSharedValue<number>(theme.opacity.disabled);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  useEffect(() => {
    opacity.set(
      withRepeat(withTiming(1, SKELETON_PULSE), -1, true, undefined, ReduceMotion.System),
    );
  }, [opacity]);

  if (props.shape === 'photo') {
    return <Animated.View style={[styles.fill, styles.photo, pulse]} />;
  }
  if (props.shape === 'circle') {
    const size = theme.avatarSizes[props.size];
    return (
      <Animated.View style={[styles.fill, styles.circle, { width: size, height: size }, pulse]} />
    );
  }
  if (props.shape === 'bubble') {
    return (
      <View style={props.side === 'end' ? styles.end : styles.start}>
        <Animated.View style={[styles.fill, styles.bubble, styles[props.width], pulse]} />
      </View>
    );
  }
  if (props.shape === 'chip') {
    return (
      <Animated.View
        style={[
          styles.fill,
          styles.chip,
          props.width === 'day' ? styles.day : [styles.pill, styles[props.width]],
          pulse,
        ]}
      />
    );
  }
  return (
    <View
      style={[
        styles.line,
        props.align === 'center' && styles.centred,
        { height: theme.lineHeights[props.variant] },
      ]}>
      <Animated.View
        style={[
          styles.fill,
          styles.bar,
          styles[props.width],
          { height: theme.fontSizes[props.variant] },
          pulse,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    backgroundColor: theme.colors.surface.subtle,
  },
  circle: {
    borderRadius: theme.radii.full,
  },
  photo: {
    width: '100%',
    aspectRatio: theme.photoCompare.aspectRatio,
    borderRadius: theme.radii.md,
  },
  line: {
    justifyContent: 'center',
  },
  centred: {
    alignItems: 'center',
  },
  bar: {
    borderRadius: theme.radii.sm,
  },
  chip: {
    height: theme.touchTarget,
  },
  pill: {
    borderRadius: theme.radii.full,
  },
  day: {
    width: theme.touchTarget,
    borderRadius: theme.radii.md,
  },
  bubble: {
    height: BUBBLE_HEIGHT,
    borderRadius: theme.radii.lg,
  },
  start: {
    alignItems: 'flex-start',
  },
  end: {
    alignItems: 'flex-end',
  },
  // Shares of the row, so lines end at different points as text does.
  full: {
    width: '100%',
  },
  long: {
    width: '60%',
  },
  short: {
    width: '35%',
  },
});
