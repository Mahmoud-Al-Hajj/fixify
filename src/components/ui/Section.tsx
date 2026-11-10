import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { theme } from '@/theme/theme';

export type SectionVariant = 'plain' | 'card';

const TITLE_STYLES = {
  // The section title of node 24:6002, on every titled section (P3).
  default: { variant: 'heading6Semibold', color: 'text.heading' },
  overline: { variant: 'overline', color: 'textMuted.default' },
} as const;

export type SectionTitleVariant = keyof typeof TITLE_STYLES;

export interface SectionProps {
  title: string;
  children: ReactNode;
  // 'card' puts the children in a flat Card, spaced spacing.sm.
  variant?: SectionVariant;
  titleVariant?: SectionTitleVariant;
}

// A titled group of content on a screen.
export function Section({
  title,
  children,
  variant = 'plain',
  titleVariant = 'default',
}: SectionProps) {
  return (
    <View style={styles.section}>
      <Typography {...TITLE_STYLES[titleVariant]}>{title}</Typography>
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
