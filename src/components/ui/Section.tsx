import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { theme } from '@/theme/theme';

export type SectionVariant = 'plain' | 'card';

export interface SectionProps {
  title: string;
  children: ReactNode;
  // 'card' puts the children in a flat Card, spaced spacing.sm.
  variant?: SectionVariant;
}

// A titled group of content on a screen.
export function Section({ title, children, variant = 'plain' }: SectionProps) {
  return (
    <View style={styles.section}>
      <Typography variant="heading7Bold" color="text.heading">
        {title}
      </Typography>
      {variant === 'card' ? (
        <Card variant="flat">
          <View style={styles.card}>{children}</View>
        </Card>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: theme.spacing.sm,
  },
  card: {
    gap: theme.spacing.sm,
  },
});
