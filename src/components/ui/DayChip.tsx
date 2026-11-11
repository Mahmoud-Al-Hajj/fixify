import { Pressable, StyleSheet } from 'react-native';

import { theme } from '@/theme/theme';
import { RIPPLE_ON_BRAND, RIPPLE_ON_LIGHT } from './ripple';
import { Typography } from './Typography';

export interface DayChipProps {
  // "Wed"
  weekday: string;
  // "11"
  day: string;
  selected: boolean;
  onPress: () => void;
  // The whole day and what it holds, e.g. "Wed 11 Nov, 3 times".
  accessibilityLabel: string;
}

// One day in a row of days, weekday over date, as the dates in the schedule
// sheet of "Tasker's Profile.png". Only one is chosen, so it reads as a radio
// button; chosen, it is filled like a chosen Chip.
export function DayChip({ weekday, day, selected, onPress, accessibilityLabel }: DayChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: selected }}
      android_ripple={selected ? RIPPLE_ON_BRAND : RIPPLE_ON_LIGHT}
      style={[styles.base, selected ? styles.selected : styles.unselected]}>
      <Typography
        variant="captionM"
        color={selected ? 'text.inverse' : 'textMuted.default'}
        align="center">
        {weekday}
      </Typography>
      <Typography
        variant="heading6Semibold"
        color={selected ? 'text.inverse' : 'text.heading'}
        align="center">
        {day}
      </Typography>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: theme.touchTarget,
    minWidth: theme.touchTarget,
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: theme.borderWidth,
    // Keeps the press ripple inside the rounded corners.
    overflow: 'hidden',
  },
  selected: {
    backgroundColor: theme.colors.primary.default,
    borderColor: theme.colors.primary.default,
  },
  unselected: {
    backgroundColor: theme.colors.surface.default,
    borderColor: theme.colors.border.default,
  },
});
