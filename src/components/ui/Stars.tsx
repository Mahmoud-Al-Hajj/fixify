import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { STAR_COUNT, starFills, type StarFill } from '@/lib/stars';
import type { ColorPath } from '@/theme/types';

export interface StarsProps {
  // 0–5; shown to the nearest half star.
  value: number;
  size: 'sm' | 'lg';
}

const ICON: Record<StarFill, IconName> = {
  full: 'star',
  half: 'star-half',
  empty: 'star-outline',
};

// secondary.dark, not the design's secondary.default (2.85:1): filled stars
// carry the rating, so they need 3:1 on white.
const COLOR: Record<StarFill, ColorPath> = {
  full: 'secondary.dark',
  half: 'secondary.dark',
  // 3.4:1 on white, as StarInput's: the empty stars are half of reading "3 of 5".
  empty: 'textMuted.faint',
};

// A row of five stars (node 24:6002, "Stars"), read out as one value.
export function Stars({ value, size }: StarsProps) {
  const spoken = Number.isInteger(value) ? String(value) : value.toFixed(1);

  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${spoken} out of ${STAR_COUNT} stars`}>
      {starFills(value).map((fill, index) => (
        <Icon key={index} name={ICON[fill]} size={size} color={COLOR[fill]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
