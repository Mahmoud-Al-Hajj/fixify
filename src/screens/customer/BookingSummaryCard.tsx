import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { Typography } from '@/components/ui/Typography';
import { theme } from '@/theme/theme';

export interface BookingSummaryCardProps {
  providerName: string;
  categoryName: string;
  // DetailRows, and an optional MetaRow after them.
  children: ReactNode;
}

// Who and what, then the booking's label/value rows, as the Summary frame
// (26:9583) and the job screen's card. The caller wraps it in its Card.
export function BookingSummaryCard({
  providerName,
  categoryName,
  children,
}: BookingSummaryCardProps) {
  return (
    <View style={styles.summary}>
      <View style={styles.person}>
        <Avatar name={providerName} size="sm" />
        <Typography variant="label" color="text.heading">
          {providerName}
        </Typography>
      </View>
      <Typography variant="titleSmall" color="text.heading">
        {categoryName}
      </Typography>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    gap: theme.spacing.sm,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
});
