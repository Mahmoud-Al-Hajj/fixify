import { StyleSheet, View } from 'react-native';

import { Typography } from './Typography';
import { theme } from '@/theme/theme';
import type { ColorPath } from '@/theme/types';

export interface StatusBandProps {
  label: string;
  color: ColorPath;
}

// A status as a strip across the top of a card ("Scheduled appointments with
// tasker.png"). The strip is the same neutral tone for every status; the
// label's color carries the meaning, and lib/jobStatus.ts picks it.
export function StatusBand({ label, color }: StatusBandProps) {
  return (
    <View style={styles.band}>
      <Typography variant="captionM" color={color} align="center">
        {label}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: theme.colors.surface.subtle,
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
});
