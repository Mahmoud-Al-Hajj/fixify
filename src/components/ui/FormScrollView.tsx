import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { theme } from '@/theme/theme';

export interface FormScrollViewProps {
  children: ReactNode;
}

// A full-screen form that stays usable with the keyboard up. As the keyboard
// opens, the focused field scrolls into view with it, kept this far above it;
// taps reach buttons while it's open. The form starts at the top, so it
// doesn't move when the keyboard takes part of the screen.
const FIELD_GAP_ABOVE_KEYBOARD = theme.spacing.lg;

export function FormScrollView({ children }: FormScrollViewProps) {
  return (
    <KeyboardAwareScrollView
      bottomOffset={FIELD_GAP_ABOVE_KEYBOARD}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      {children}
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.lg,
    gap: theme.spacing.xl,
  },
});
