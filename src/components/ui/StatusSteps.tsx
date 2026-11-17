import { StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface StatusStepsProps {
  steps: readonly string[];
  // The step under way (0-indexed); steps.length once every step is done.
  current: number;
}

// Where a process stands, as a row of labelled segments: a step behind it is
// filled and checked, the one under way filled and in brand blue, the ones
// ahead grey. The check and the label carry it, not colour alone. One stop
// for a screen reader: "Step 2 of 4, Booked".
export function StatusSteps({ steps, current }: StatusStepsProps) {
  const total = steps.length;
  const spoken =
    current >= total
      ? `All ${total} steps done`
      : `Step ${current + 1} of ${total}, ${steps[current]}`;
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Progress"
      accessibilityValue={{ text: spoken }}>
      {steps.map((label, index) => {
        const isDone = index < current;
        const isCurrent = index === current;
        return (
          <View key={label} style={styles.step}>
            <View style={[styles.bar, isDone || isCurrent ? styles.reached : styles.ahead]} />
            <View style={styles.label}>
              {isDone ? <Icon name="checkmark" size="sm" color="primary.default" /> : null}
              <View style={styles.text}>
                <Typography
                  variant="labelSmall"
                  color={
                    isCurrent ? 'primary.default' : isDone ? 'text.heading' : 'textMuted.default'
                  }>
                  {label}
                </Typography>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  step: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  bar: {
    height: theme.progressHeight,
    borderRadius: theme.radii.full,
  },
  reached: {
    backgroundColor: theme.colors.primary.default,
  },
  ahead: {
    backgroundColor: theme.colors.border.default,
  },
  label: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Wraps under a large font rather than pushing the next step.
  text: {
    flexShrink: 1,
  },
});
