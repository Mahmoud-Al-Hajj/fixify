import { StyleSheet, View } from 'react-native';

import { Button } from './Button';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface ErrorStateProps {
  message: string;
  onRetry: () => void;
  retrying?: boolean;
}

// A failed or empty load the user can try again.
export function ErrorState({ message, onRetry, retrying = false }: ErrorStateProps) {
  return (
    <View style={styles.container}>
      <Typography variant="bodyM" color="textMuted.default" align="center">
        {message}
      </Typography>
      <Button label="Try again" onPress={onRetry} loading={retrying} fullWidth />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    gap: theme.spacing.md,
  },
});
