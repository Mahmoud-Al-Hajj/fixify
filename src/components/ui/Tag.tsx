import { StyleSheet, View } from 'react-native';

import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface TagProps {
  label: string;
}

// A label in an outlined pill on the brand card, e.g. a provider's trade.
// Display only: it can't be pressed.
export function Tag({ label }: TagProps) {
  return (
    <View style={styles.tag}>
      <Typography variant="captionM" color="text.inverse">
        {label}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.full,
    borderWidth: 1,
    borderColor: theme.colors.primary.deep,
  },
});
