import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { IconBadge } from '@/components/ui/IconBadge';
import { Typography } from '@/components/ui/Typography';
import { theme } from '@/theme/theme';

export interface AiEntryCardProps {
  // Opens the intake.
  onPress: () => void;
}

// Home's second task after the job that needs the customer: describing a
// problem to the AI when they don't know the trade. In the place of node
// 32:5579's promo banner, a deliberate departure (UI pass 3, H1).
export function AiEntryCard({ onPress }: AiEntryCardProps) {
  return (
    <Card
      variant="flat"
      onPress={onPress}
      accessibilityLabel="Not sure who to call? Describe it or send a photo, and Fixify AI suggests the trade">
      <View style={styles.row}>
        <IconBadge name="sparkles" tone="primary" />
        <View style={styles.details}>
          <Typography variant="labelSmall" color="primary.default">
            Fixify AI
          </Typography>
          <Typography variant="label" color="text.heading">
            Not sure who to call?
          </Typography>
          <Typography variant="bodySmall" color="textMuted.default">
            Describe it or send a photo. Fixify AI suggests the trade.
          </Typography>
        </View>
        <Icon name="chevron-forward" size="sm" color="textMuted.subtle" />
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
  details: {
    flex: 1,
    gap: theme.spacing.xs,
  },
});
