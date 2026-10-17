import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { theme } from '@/theme/theme';

export type CardVariant = 'default' | 'tile';

export interface CardProps {
  children: ReactNode;
  variant?: CardVariant;
}

// A bordered surface. A tile also fills the height its row gives it and
// centres its content, so tiles in one row line up.
export function Card({ children, variant = 'default' }: CardProps) {
  return <View style={[styles.base, variant === 'tile' && styles.tile]}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: theme.colors.surface.default,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
  },
  tile: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
