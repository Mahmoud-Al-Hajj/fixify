import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { jobsStore } from '@/stores/JobsStore';
import { JobCard } from '@/screens/shared/JobCard';
import { theme } from '@/theme/theme';

const ROLE = REQUEST_ACTOR_ROLE.CUSTOMER;

function reload(): void {
  jobsStore.load(ROLE);
}

// Module-level, so the memoised cards get the same callback every render.
function openJob(jobId: string): void {
  router.push({ pathname: '/jobs/[id]', params: { id: jobId } });
}

// The customer's jobs, newest first, from "Scheduled appointments with
// tasker.png" as one list: the status band says where each one stands.
// Fetched again on every visit and on pull.
export const JobsScreen = observer(function JobsScreen() {
  useFocusEffect(useCallback(reload, []));

  const store = jobsStore;
  // Until load() runs on focus, the store may still hold the other side.
  const hasJobs = store.role === ROLE && store.hasLoaded;

  return (
    <Screen edges={['top', 'right', 'left']} background="surface.background">
      <View style={styles.header}>
        <Typography variant="heading2" color="text.secondary">
          My jobs
        </Typography>
      </View>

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
          <EmptyState message="No jobs yet. Book a provider from Home." />
        </View>
      ) : (
        <FlatList
          data={store.requests}
          keyExtractor={(job) => job.id}
          renderItem={({ item }) => <JobCard job={item} role={ROLE} onPress={openJob} />}
          contentContainerStyle={styles.list}
          refreshing={store.isLoading}
          onRefresh={reload}
          ListHeaderComponent={store.error ? <Notice message={store.error} /> : null}
        />
      )}
    </Screen>
  );
});

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
  },
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  list: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
});
