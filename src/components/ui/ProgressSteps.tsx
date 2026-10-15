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
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total - 1, now: current }}>
      {Array.from({ length: total }, (_, index) => (
        <View key={index} style={[styles.line, index === current ? styles.active : styles.inactive]} />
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
    height: 4, // unverified against Figma — MCP rate-limited when this was built
    borderRadius: theme.radii.full,
  },
  active: {
    backgroundColor: theme.colors.secondary.default,
  },
  inactive: {
    backgroundColor: theme.colors.border.default,
  },
});
