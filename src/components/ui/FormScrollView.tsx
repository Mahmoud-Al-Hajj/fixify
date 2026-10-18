import { useHeaderHeight } from 'expo-router/react-navigation';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet } from 'react-native';

import { theme } from '@/theme/theme';

export interface FormScrollViewProps {
  children: ReactNode;
}

// A full-screen form that stays usable with the keyboard up. The app is
// edge-to-edge, so the window doesn't resize for the keyboard; the padding
// keeps the scroll area above it, and taps reach buttons while it's open.
export function FormScrollView({ children }: FormScrollViewProps) {
  // The keyboard's position is measured from the top of the window, the view's
  // from the top of its screen, which starts below any header.
  // Must render inside a navigator; every form screen is inside a Stack.
  const headerHeight = useHeaderHeight();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
      style={styles.keyboardAvoider}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoider: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.xl,
  },
});
