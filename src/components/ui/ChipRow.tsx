import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { theme } from '@/theme/theme';

export interface ChipRowProps {
  children: ReactNode;
  // What the set is, read out before its chips.
  accessibilityLabel: string;
  // 'single': one chip at a time, read out as a radio group.
  selection?: 'multiple' | 'single';
}

// A set of chips, wrapping onto as many lines as it needs. Named for screen
// readers, so the chips are heard as one set (WCAG 1.3.1; approved
// 2026-11-14, step 2c).
export function ChipRow({ children, accessibilityLabel, selection = 'multiple' }: ChipRowProps) {
  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={selection === 'single' ? 'radiogroup' : undefined}
      style={styles.row}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
});
