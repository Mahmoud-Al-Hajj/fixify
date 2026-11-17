import { StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { theme } from '@/theme/theme';

export interface DetailRowProps {
  label: string;
  value: string;
}

// A label on the left and its value on the right, as in Task Info
// ("Scheduled appointments with tasker.png"). Used on both sides' job screens.
export function DetailRow({ label, value }: DetailRowProps) {
  return (
    // Read as one item, "Urgency: Urgent", not two stops.
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      {/* Both sides shrink, so at a large font neither is squeezed to a few letters. */}
      <View style={styles.shrink}>
        <Typography variant="bodySmall" color="textMuted.default">
          {label}
        </Typography>
      </View>
      <View style={styles.shrink}>
        <Typography variant="body" color="text.heading" align="right">
          {value}
        </Typography>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  shrink: {
    flexShrink: 1,
  },
});
