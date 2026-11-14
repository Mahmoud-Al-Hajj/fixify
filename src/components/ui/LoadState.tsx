import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { theme } from '@/theme/theme';

export interface LoadStateProps {
  // A Spinner, ErrorState or EmptyState, or a choice between them.
  children: ReactNode;
}

// Centres a loading, error or empty state in the space the screen has left.
export function LoadState({ children }: LoadStateProps) {
  return <View style={styles.container}>{children}</View>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
});
