import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { theme } from '@/theme/theme';

export interface FooterProps {
  children: ReactNode;
}

// A screen's main action, fixed below its Page in thumb reach. White with a
// hairline over it, so it reads as a dock the page scrolls under, as M3's
// bottom app bar (approved 2026-11-14, step 2b). It pads the system bar's
// inset itself, so the white runs to the edge: its Screen leaves out the
// 'bottom' edge while it shows.
export function Footer({ children }: FooterProps) {
  const { bottom } = useSafeAreaInsets();
  // The inset is per device: the one dynamic value here.
  return (
    <View style={[styles.footer, { paddingBottom: theme.spacing.md + bottom }]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface.default,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border.default,
  },
});
