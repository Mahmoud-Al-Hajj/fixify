import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Typography } from '@/components/ui/Typography';
import type { GeoPoint } from '@/lib/geo';
import { PinMap } from '@/screens/shared/PinMap';
import { theme } from '@/theme/theme';

export interface BookingPinPreviewProps {
  pin: GeoPoint | null;
  onPress: () => void;
}

// The booking's map pin, opening the picker (M2, approved 2026-11-15). Without
// a pin, a row asking for one; with one, a still map of the place under the
// same pin (move 1). One card, one label.
export function BookingPinPreview({ pin, onPress }: BookingPinPreviewProps) {
  if (pin === null) {
    return (
      <Card variant="flat" onPress={onPress} accessibilityLabel="Pin your address on the map">
        <View style={styles.row}>
          <Icon name="location-outline" color="primary.default" />
          <View style={styles.text}>
            <Typography variant="label" color="text.heading">
              Pin your address on the map
            </Typography>
            <Typography variant="bodySmall" color="textMuted.default">
              Helps the provider find you
            </Typography>
          </View>
          <Icon name="chevron-forward" color="textMuted.subtle" />
        </View>
      </Card>
    );
  }
  return (
    <Card variant="flat" onPress={onPress} accessibilityLabel="Pinned location. Change">
      <View style={styles.pinned}>
        <PinMap pin={pin} />
        <View style={styles.row}>
          <Icon name="location-outline" color="primary.default" />
          <View style={styles.text}>
            <Typography variant="label" color="text.heading">
              Pinned on the map
            </Typography>
          </View>
          <Typography variant="label" color="primary.default">
            Change
          </Typography>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  text: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  pinned: {
    gap: theme.spacing.sm,
  },
});
