import { StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface StatusStampProps {
  label: string;
}

// A small status label in a green-tinted pill with a dot, for an open state.
// Display only; it shows a saved state, never a pending one.
export function StatusStamp({ label }: StatusStampProps) {
  return (
    <View style={styles.stamp}>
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
    backgroundColor: theme.colors.secondary.tint,
  },
});
