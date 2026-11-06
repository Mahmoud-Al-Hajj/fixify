import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface EmptyStateProps {
  message: string;
  // A large, quiet glyph above the message ("Scheduled appointments with
  // tasker.png", empty My Tasks).
  icon?: IconName;
}

// A load that succeeded with nothing in it. A failed load is ErrorState.
export function EmptyState({ message, icon }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      {icon ? <Icon name={icon} size="xl" color="textMuted.disabled" /> : null}
      <Typography variant="bodyM" color="textMuted.default" align="center">
        {message}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
});
