import { StyleSheet, View } from 'react-native';

import { theme } from '@/theme/theme';

export interface ProgressStepsProps {
  total: number;
  current: number; // 0-indexed
}

export function ProgressSteps({ total, current }: ProgressStepsProps) {
  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ text: `Step ${current + 1} of ${total}` }}>
      {Array.from({ length: total }, (_, index) => (
        <View
          key={index}
          style={[styles.line, index === current ? styles.active : styles.inactive]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  line: {
    flex: 1,
    height: theme.progressHeight,
    borderRadius: theme.radii.full,
  },
  // secondary.dark, not the design's secondary.default (2.9:1): the bar shows
  // the step, so it needs 3:1 on white (4.2:1).
  active: {
    backgroundColor: theme.colors.secondary.dark,
  },
  inactive: {
    backgroundColor: theme.colors.border.default,
  },
});
