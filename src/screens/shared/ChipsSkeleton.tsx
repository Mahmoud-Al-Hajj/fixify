import { StyleSheet, View } from 'react-native';

import { Skeleton } from '@/components/ui/Skeleton';
import { theme } from '@/theme/theme';

export interface ChipsSkeletonProps {
  // Read out once for the group, e.g. "Loading trades".
  accessibilityLabel: string;
  // Also the row of days above, as the slot picker has.
  days?: boolean;
}

// Mixed widths, so the set reads as words rather than a grid (approved
// 2026-11-14, step 4a).
const CHIPS = [
  { key: 'first', width: 'long' },
  { key: 'second', width: 'short' },
  { key: 'third', width: 'short' },
  { key: 'fourth', width: 'long' },
  { key: 'fifth', width: 'short' },
] as const;

const DAYS = ['first', 'second', 'third', 'fourth', 'fifth'];

// A chip set's first load, in the chips' own footprint, so the real ones land
// where these were: trades, or the slot picker's days and times. One stop for
// a screen reader.
export function ChipsSkeleton({ accessibilityLabel, days = false }: ChipsSkeletonProps) {
  return (
    <View
      style={styles.group}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}>
      {days ? (
        <View style={styles.days}>
          {DAYS.map((day) => (
            <Skeleton key={day} shape="chip" width="day" />
          ))}
        </View>
      ) : null}
      <View style={styles.chips}>
        {CHIPS.map(({ key, width }) => (
          <Skeleton key={key} shape="chip" width={width} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: theme.spacing.sm,
  },
  days: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
});
