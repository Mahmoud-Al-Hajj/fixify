import { StyleSheet, View } from 'react-native';

import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface NoticeProps {
  message: string;
}

// A message that must not be missed, such as a safety warning. Announced as
// an alert by screen readers.
export function Notice({ message }: NoticeProps) {
  return (
    <View style={styles.danger} accessibilityRole="alert">
      <Typography variant="bodyM" color="status.error">
        {message}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  danger: {
    padding: theme.spacing.md,
    borderWidth: theme.borderWidth,
    borderColor: theme.colors.status.error,
    borderRadius: theme.radii.md,
  },
});
