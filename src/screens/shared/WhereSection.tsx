import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { MetaRow } from '@/components/ui/MetaRow';
import { Section } from '@/components/ui/Section';
import { Typography } from '@/components/ui/Typography';
import { theme } from '@/theme/theme';

export interface WhereSectionProps {
  address: string;
  // The customer's note for the provider: building, floor, landmark.
  directions: string | null;
  isUrgent: boolean;
  // Under the text: the customer's pin line, the provider's map and button.
  children?: ReactNode;
}

// Where the job is, the same card on both sides' job screens: the address,
// the directions muted under it, and Urgent in red with its icon, as on the
// job card.
export function WhereSection({ address, directions, isUrgent, children }: WhereSectionProps) {
  return (
    <Section title="Where" variant="card">
      <View style={styles.iconRow}>
        <Icon name="location-outline" size="sm" color="textMuted.subtle" />
        <View style={styles.grow}>
          <Typography variant="body" color="text.heading">
            {address}
          </Typography>
        </View>
      </View>
      {directions !== null ? (
        <Typography variant="body" color="textMuted.default">
          {directions}
        </Typography>
      ) : null}
      {isUrgent ? <MetaRow icon="alert-circle-outline" text="Urgent" color="urgent" /> : null}
      {children}
    </Section>
  );
}

const styles = StyleSheet.create({
  iconRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
  },
  grow: {
    flex: 1,
  },
});
