import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { HeaderBand } from '@/components/ui/HeaderBand';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { jobsStore, type JobGroupKey } from '@/stores/JobsStore';
import { JobCard } from '@/screens/shared/JobCard';
import { JobTabs } from '@/screens/shared/JobTabs';
import { theme } from '@/theme/theme';

const ROLE = REQUEST_ACTOR_ROLE.CUSTOMER;

const EMPTY_MESSAGES: Record<JobGroupKey, string> = {
  toDo: 'Nothing waiting on a provider.',
  booked: 'Nothing booked yet.',
  past: 'No past jobs yet.',
};

function reload(): void {
  jobsStore.load(ROLE);
}

// Module-level, so the memoised cards get the same callback every render.
function openJob(jobId: string): void {
  router.push({ pathname: '/jobs/[id]', params: { id: jobId } });
}

// The customer's jobs, newest first, from "Scheduled appointments with
// tasker.png"): Waiting / Booked / Past tabs, which carry the counts, over the
// list, the status band on each card saying where it stands. Home's blue band
// ("Home (1).png") carries the title. Fetched again on every visit and on pull.
export const JobsScreen = observer(function JobsScreen() {
  useFocusEffect(
    useCallback(() => {
      reload();
      // Light icons on the blue band, only while this screen is showing.
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  const store = jobsStore;
  // Until load() runs on focus, the store may still hold the other side.
  const hasJobs = store.role === ROLE && store.hasLoaded;

  return (
    <Screen edges={['right', 'left']} background="surface.background">
      <HeaderBand title="My jobs" />

      {!hasJobs && store.error ? (
        <View style={styles.state}>
          <ErrorState message={store.error} onRetry={reload} retrying={store.isLoading} />
        </View>
      ) : !hasJobs ? (
        <View style={styles.state}>
          <Spinner accessibilityLabel="Loading your jobs" />
        </View>
      ) : store.isEmpty ? (
        <View style={styles.state}>
          <EmptyState icon="clipboard-outline" message="No jobs yet. Book a provider from Home." />
        </View>
      ) : (
        <>
          <View style={styles.header}>
            {store.error ? <Notice message={store.error} /> : null}
            <JobTabs toDoLabel="Waiting" />
          </View>
          <FlatList
            data={store.selectedJobs}
            keyExtractor={(job) => job.id}
            renderItem={({ item }) => <JobCard job={item} role={ROLE} onPress={openJob} />}
            contentContainerStyle={styles.list}
            refreshing={store.isLoading}
            onRefresh={reload}
            ListEmptyComponent={
              <View style={styles.empty}>
                <EmptyState
                  icon="clipboard-outline"
                  message={EMPTY_MESSAGES[store.selectedGroup]}
                />
              </View>
            }
          />
        </>
      )}
    </Screen>
  );
});

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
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
