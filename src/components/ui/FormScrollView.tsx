import { useHeaderHeight } from 'expo-router/react-navigation';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet } from 'react-native';

import { theme } from '@/theme/theme';

export type FormScrollViewAlign = 'center' | 'top';

export interface FormScrollViewProps {
  children: ReactNode;
  // 'center' for a short form alone on its screen (sign-in); 'top' for a form
  // under a header, with the page's padding and the gap between its groups.
  align?: FormScrollViewAlign;
}

// A full-screen form that stays usable with the keyboard up. The app is
// edge-to-edge, so the window doesn't resize for the keyboard; the padding
// keeps the scroll area above it, and taps reach buttons while it's open.
export function FormScrollView({ children, align = 'center' }: FormScrollViewProps) {
  // The keyboard's position is measured from the top of the window, the view's
  // from the top of its screen, which starts below any header.
  // Must render inside a navigator; every form screen is inside a Stack.
  const headerHeight = useHeaderHeight();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
      style={styles.keyboardAvoider}>
      <ScrollView
        contentContainerStyle={align === 'top' ? styles.top : styles.center}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoider: {
    flex: 1,
  },
  center: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.xl,
  },
  // As Page's, so a form and the screens around it share one rhythm.
  top: {
    flexGrow: 1,
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
});
