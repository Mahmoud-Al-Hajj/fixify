import { StyleSheet, View } from 'react-native';

import { Typography } from './Typography';
import { resolveColor, theme } from '@/theme/theme';
import type { ColorPath } from '@/theme/types';

export interface StatusBandProps {
  label: string;
  // The label's color and the strip's fill; lib/jobStatus.ts picks both.
  color: ColorPath;
  background: ColorPath;
}

// A status as a tinted strip across the top of a card ("Scheduled
// appointments with tasker.png": green while booked, blue when completed,
// gray when ended).
export function StatusBand({ label, color, background }: StatusBandProps) {
  return (
    // The fill is per status, so it can't live in the stylesheet. A change of
    // label is read out.
    <View
      accessibilityLiveRegion="polite"
      style={[styles.band, { backgroundColor: resolveColor(background) }]}>
      <Typography variant="labelSmall" color={color} align="center">
        {label}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
});
