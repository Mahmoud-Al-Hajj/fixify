import { StyleSheet, View } from 'react-native';

import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface EmptyStateAction {
  label: string;
  onPress: () => void;
}

export interface EmptyStateProps {
  message: string;
  // A large, quiet glyph above the message ("Scheduled appointments with
  // tasker.png", empty My Tasks).
  icon?: IconName;
  // The one next step, when the screen doesn't already show it.
  action?: EmptyStateAction;
}

// A load that succeeded with nothing in it. A failed load is ErrorState.
export function EmptyState({ message, icon, action }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      {icon ? <Icon name={icon} size="xl" color="textMuted.disabled" /> : null}
      <Typography variant="bodyM" color="textMuted.default" align="center">
        {message}
      </Typography>
      {action ? (
        <View style={styles.action}>
          <Button label={action.label} onPress={action.onPress} fullWidth />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  // With the gap, md below the message, as in ErrorState.
  action: {
    alignSelf: 'stretch',
    paddingTop: theme.spacing.sm,
  },
});
