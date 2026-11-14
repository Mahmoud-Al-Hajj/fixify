import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Typography } from './Typography';
import { SCRIM_ENTERING, SHEET_ENTERING } from '@/lib/motion';
import { theme } from '@/theme/theme';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  // Read out when the sheet opens, and shown at its top.
  title: string;
  children: ReactNode;
}

// A modal bottom sheet, as M3's: it rises over a scrim and holds the screen
// until it is closed, by the scrim, Android's back, or a choice inside it.
// Built on RN's Modal, a separate window that keeps screen readers inside it
// (3a; @gorhom/bottom-sheet doesn't support Reanimated 4, docs/decisions.md).
export function Sheet({ visible, onClose, title, children }: SheetProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.window}>
        {/* Absolute because the panel lies over it. */}
        <Animated.View entering={SCRIM_ENTERING} style={styles.scrim}>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={styles.fill}
          />
        </Animated.View>
        <Animated.View
          entering={SHEET_ENTERING}
          accessibilityViewIsModal
          // The inset is per device: the one dynamic value here.
          style={[styles.panel, { paddingBottom: theme.spacing.lg + bottom }]}>
          <Typography variant="titleSmall" color="text.heading">
            {title}
          </Typography>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  window: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.surface.scrim,
  },
  fill: {
    flex: 1,
  },
  panel: {
    backgroundColor: theme.colors.surface.default,
    borderTopLeftRadius: theme.radii.xl,
    borderTopRightRadius: theme.radii.xl,
    paddingTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.md,
  },
});
