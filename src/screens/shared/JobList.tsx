import { observer } from 'mobx-react-lite';
import type { ReactNode } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { Notice } from '@/components/ui/Notice';
import { JobCard, type JobCardProps } from '@/screens/shared/JobCard';
import { JobTabs } from '@/screens/shared/JobTabs';
import { jobsStore, type JobGroupKey } from '@/stores/JobsStore';
import { theme } from '@/theme/theme';

export interface JobListProps {
  role: JobCardProps['role'];
  // The first tab's name in the role's voice: "To do" or "Requests".
  toDoLabel: string;
  // One for each of the role's tabs; the provider's alone has Waiting.
  emptyMessages: Partial<Record<JobGroupKey, string>>;
  // Module-level on the screen, so the memoised cards get the same callback.
  onOpenJob: (jobId: string) => void;
  // The spinner shows while this runs, only on a pull.
  onRefresh: () => Promise<unknown>;
  // Shown above the error notice: the provider's paused and district cards.
  children?: ReactNode;
}

// The job list for both roles: the tabs fixed above it, a card per job in the
// selected tab, and that tab's empty message.
export const JobList = observer(function JobList({
  role,
  toDoLabel,
  emptyMessages,
  onOpenJob,
  onRefresh,
  children,
}: JobListProps) {
  const store = jobsStore;
  return (
    <>
      <View style={styles.header}>
        {children}
        {store.error ? <Notice message={store.error} /> : null}
        <JobTabs role={role} toDoLabel={toDoLabel} />
      </View>
      <FlatList
        data={store.selectedJobs}
        keyExtractor={(job) => job.id}
        renderItem={({ item }) => <JobCard job={item} role={role} onPress={onOpenJob} />}
        contentContainerStyle={styles.list}
        refreshing={store.pull.isPulling}
        onRefresh={() => store.pull.run(onRefresh)}
        ListEmptyComponent={
          <View style={styles.empty}>
            <EmptyState
              icon="clipboard-outline"
              message={emptyMessages[store.selectedGroup] ?? ''}
            />
          </View>
        }
      />
    </>
  );
});

const styles = StyleSheet.create({
  list: {
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  // Fixed above the list, so the tabs stay in reach while it scrolls.
  header: {
    gap: theme.spacing.sm,
    paddingTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
  },
  empty: {
    paddingTop: theme.spacing.xl,
  },
});
