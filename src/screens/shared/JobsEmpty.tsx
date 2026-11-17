import { observer } from 'mobx-react-lite';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { EmptyState, type EmptyStateAction } from '@/components/ui/EmptyState';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { RefreshControl } from '@/components/ui/RefreshControl';
import { jobsStore } from '@/stores/JobsStore';
import { theme } from '@/theme/theme';

export interface JobsEmptyProps {
  message: string;
  action?: EmptyStateAction;
  // The spinner shows while this runs, only on a pull.
  onRefresh: () => Promise<unknown>;
  // Shown above the error notice: the provider's paused and district cards.
  children?: ReactNode;
}

// Both roles' jobs screen once it loaded with no jobs at all: one centred
// message instead of empty tabs, still pulled to refresh (P5).
export const JobsEmpty = observer(function JobsEmpty({
  message,
  action,
  onRefresh,
  children,
}: JobsEmptyProps) {
  const store = jobsStore;
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={store.pull.isPulling}
          onRefresh={() => store.pull.run(onRefresh)}
        />
      }>
      {children}
      {store.error ? <Notice message={store.error} /> : null}
      <LoadState>
        <EmptyState icon="clipboard-outline" message={message} action={action} />
      </LoadState>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
});
