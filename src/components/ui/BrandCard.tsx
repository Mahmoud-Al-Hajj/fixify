import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { theme } from '@/theme/theme';

export interface BrandCardProps {
  children: ReactNode;
  // Set apart below a hairline, e.g. a row of figures.
  footer?: ReactNode;
}

// One object on the deep brand surface: the provider's profile card ("P2 · Pro
// badge"). Text on it uses text.inverse and primary.tint. It doesn't move.
export function BrandCard({ children, footer }: BrandCardProps) {
  return (
    <View style={styles.card}>
      {children}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    borderRadius: theme.radii.xl,
    backgroundColor: theme.colors.primary.ink,
  },
  footer: {
    paddingTop: theme.spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.primary.deep,
  },
});
