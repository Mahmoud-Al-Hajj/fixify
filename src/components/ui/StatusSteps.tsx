import { StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';
import type { ColorPath } from '@/theme/types';

export interface StatusStepsProps {
  steps: readonly string[];
  // The step under way (0-indexed); steps.length once every step is done.
  current: number;
}

type StepState = 'done' | 'current' | 'ahead';

const LABEL_COLOR: Record<StepState, ColorPath> = {
  done: 'textMuted.default',
  current: 'primary.default',
  ahead: 'textMuted.subtle',
};

function lineColor(reached: boolean) {
  return reached ? styles.reached : styles.ahead;
}

// Where a process stands, as dots on a line with the labels centred under
// them (a horizontal stepper): a step behind it is a blue dot with a check,
// the one under way a blue dot marked "you are here" with its label in brand
// blue, the ones ahead an empty ring. The mark and the label carry it, not
// colour alone. One stop for a screen reader: "Step 2 of 4, Booked".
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
        const state: StepState = index < current ? 'done' : index === current ? 'current' : 'ahead';
        return (
          <View key={label} style={styles.step}>
            <View style={styles.track}>
              {/* The first step's left half and the last's right stay unfilled. */}
              <View style={[styles.line, index > 0 && lineColor(index <= current)]} />
              <View style={[styles.dot, state === 'ahead' ? styles.ring : styles.filled]}>
                {state === 'done' ? (
                  <Icon name="checkmark" size="sm" color="text.inverse" />
                ) : state === 'current' ? (
                  <Icon name="ellipse" size="sm" color="text.inverse" />
                ) : null}
              </View>
              <View style={[styles.line, index < total - 1 && lineColor(index < current)]} />
            </View>
            <Typography variant="labelSmall" color={LABEL_COLOR[state]} align="center">
              {label}
            </Typography>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  // Each step owns half of the line on either side of its dot, so the dots
  // sit centred over their labels and the halves meet between steps.
  step: {
    flex: 1,
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  line: {
    flex: 1,
    height: theme.progressHeight,
  },
  reached: {
    backgroundColor: theme.colors.primary.default,
  },
  ahead: {
    backgroundColor: theme.colors.border.default,
  },
  dot: {
    width: theme.iconSizes.lg,
    height: theme.iconSizes.lg,
    borderRadius: theme.radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: {
    backgroundColor: theme.colors.primary.default,
  },
  ring: {
    borderWidth: theme.borderWidth,
    borderColor: theme.colors.border.default,
    backgroundColor: theme.colors.surface.default,
  },
});
