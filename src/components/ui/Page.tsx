import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { RefreshControl } from '@/components/ui/RefreshControl';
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
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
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
