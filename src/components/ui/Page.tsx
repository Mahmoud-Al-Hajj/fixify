import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';

import { theme } from '@/theme/theme';

export interface PageProps {
  children: ReactNode;
  // Pull-to-refresh; left out on a screen that doesn't refresh.
  refreshing?: boolean;
  onRefresh?: () => void;
}

// The scrolling body of a screen, inside its Screen: the page's padding and
// the gap between its groups, set once.
export function Page({ children, refreshing = false, onRefresh }: PageProps) {
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        onRefresh === undefined ? undefined : (
          // The spinner in brand blue: Android's default is the only uncoloured
          // control left (approved 2026-11-14, step 2a).
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary.default]}
          />
        )
      }>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
});
