import { Pressable, StyleSheet, View } from 'react-native';

import { RIPPLE_ON_LIGHT } from './ripple';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface MapLabelProps {
  text: string;
  // Pressable only with this; otherwise plain text on the pill.
  onPress?: () => void;
  // For when the visible text alone doesn't say what a press does.
  accessibilityLabel?: string;
}

// A small white pill over a map, set off it by a hairline as a flat Card is
// off the page (M3, approved 2026-11-15): the map picker's hint and the map
// data credit on every map.
export function MapLabel({ text, onPress, accessibilityLabel }: MapLabelProps) {
  const content = (
    <Typography variant="bodySmall" color="text.primary" align="center">
      {text}
    </Typography>
  );
  if (onPress === undefined) return <View style={styles.pill}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel ?? text}
      android_ripple={RIPPLE_ON_LIGHT}
      hitSlop={HIT_SLOP}
      style={styles.pill}>
      {content}
    </Pressable>
  );
}

// Up to touchTarget tall: the pill alone is a line of bodySmall and its padding.
const SLOP = Math.max(
  0,
  (theme.touchTarget - theme.lineHeights.bodySmall - 2 * theme.spacing.sm) / 2,
);
const HIT_SLOP = { top: SLOP, bottom: SLOP };

const styles = StyleSheet.create({
  pill: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border.default,
    backgroundColor: theme.colors.surface.default,
    // Keeps the press ripple inside the pill.
    overflow: 'hidden',
  },
});
