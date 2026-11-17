import { StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export type StatusStampTone = 'open';

export interface StatusStampProps {
  tone: StatusStampTone;
  label: string;
}

// A small status label in a tinted pill: green with a dot when open. Display
// only; it shows a saved state, never a pending one.
export function StatusStamp({ label }: StatusStampProps) {
  return (
    <View style={[styles.stamp, styles.open]}>
      <Icon name="ellipse" size="sm" color="status.success" />
      <Typography variant="labelSmall" color="secondary.ink">
        {label}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  stamp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.full,
  },
  open: {
    backgroundColor: theme.colors.secondary.tint,
  },
});
