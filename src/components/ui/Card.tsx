import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { CARD_ENTERING, PRESS_SCALE, PRESS_SPRING } from '@/lib/motion';
import { theme } from '@/theme/theme';
import { RIPPLE_ON_BRAND, RIPPLE_ON_LIGHT } from './ripple';

// In front of the card's content, so it shows over a child with its own fill.
const RIPPLE = { ...RIPPLE_ON_LIGHT, foreground: true };
const RIPPLE_FILLED = { ...RIPPLE_ON_BRAND, foreground: true };

export type CardVariant = 'default' | 'tile' | 'flat' | 'filled';

// A card that can be pressed must say what pressing it does.
export type CardProps = {
  children: ReactNode;
  variant?: CardVariant;
  // 'none' for a card in a list, which appears with its list (V12).
  entering?: 'fade' | 'none';
} & (
  | { onPress?: undefined; accessibilityLabel?: undefined }
  | { onPress: () => void; accessibilityLabel: string }
);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// A bordered surface. A tile has no border, fills the height its row gives it
// and centres its content, so tiles in one row line up. A flat card is a
// white card for a gray page with a hairline edge; the design's soft shadow
// (node 24:3300, "Taskers list card") is left out on purpose (V11,
// 2026-11-10). A filled card is solid brand blue, for the one thing on
// a screen that waits on the user; its text is text.inverse. A card fades
// up into place when it first appears, unless it is one of a list's,
// and a pressable one sinks slightly under the finger (lib/motion) and ripples.
export function Card(props: CardProps) {
  const { children, variant = 'default' } = props;
  const entering = props.entering === 'none' ? undefined : CARD_ENTERING;
  const style = [styles.base, variant !== 'default' && styles[variant]];
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  if (props.onPress === undefined) {
    return (
      <Animated.View entering={entering} style={style}>
        {children}
      </Animated.View>
    );
  }
  const pressable = (
    <AnimatedPressable
      onPress={props.onPress}
      onPressIn={() => {
        scale.set(withSpring(PRESS_SCALE, PRESS_SPRING));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, PRESS_SPRING));
      }}
      android_ripple={variant === 'filled' ? RIPPLE_FILLED : RIPPLE}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      style={[style, styles.pressable, pressStyle]}>
      {children}
    </AnimatedPressable>
  );
  if (entering === undefined) return pressable;
  // The fade on a view of its own: Reanimated lets a layout animation and the
  // press-scale transform share no view.
  return (
    <Animated.View entering={entering} style={variant === 'tile' && styles.grow}>
      {pressable}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: theme.colors.surface.default,
    borderWidth: theme.borderWidth,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
  },
  tile: {
    borderWidth: 0,
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Set off the gray page by a hairline, as ListGroup is.
  flat: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: theme.radii.lg,
  },
  filled: {
    borderWidth: 0,
    borderRadius: theme.radii.lg,
    backgroundColor: theme.colors.primary.default,
  },
  // A tile's fade wrapper fills the cell as the tile does.
  grow: {
    flexGrow: 1,
  },
  // Keeps the press ripple inside the rounded corners.
  pressable: {
    overflow: 'hidden',
  },
});
