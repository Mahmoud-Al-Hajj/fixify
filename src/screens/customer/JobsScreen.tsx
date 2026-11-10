import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';

import type { EmptyStateAction } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { HeaderBand } from '@/components/ui/HeaderBand';
import { LoadState } from '@/components/ui/LoadState';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { jobsStore, type JobGroupKey } from '@/stores/JobsStore';
import { JobList } from '@/screens/shared/JobList';
import { JobsEmpty } from '@/screens/shared/JobsEmpty';

const ROLE = REQUEST_ACTOR_ROLE.CUSTOMER;

// The customer has no Waiting tab: a quote sent is theirs to answer.
const EMPTY_MESSAGES: Record<Exclude<JobGroupKey, 'waiting'>, string> = {
  toDo: 'No open requests.',
  booked: 'Nothing booked yet.',
  past: 'No past jobs yet.',
};

// The way to a first or a next job: Home, where the trades are.
const FIND_PROVIDER: EmptyStateAction = {
  label: 'Find a provider',
  onPress: () => router.navigate('/'),
};

function reload(): Promise<void> {
  return jobsStore.load(ROLE);
}

// Module-level, so the memoised cards get the same callback every render.
function openJob(jobId: string): void {
  router.push({ pathname: '/jobs/[id]', params: { id: jobId } });
}

// The customer's jobs, newest first, from "Scheduled appointments with
// tasker.png"): Requests / Booked / Past tabs, which carry the counts, over the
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
  const hasJobs = store.hasJobsFor(ROLE);

  return (
    <Screen edges={['right', 'left']} background="surface.background">
      <HeaderBand title="My jobs" />

      {!hasJobs && store.error ? (
        <LoadState>
          <ErrorState message={store.error} onRetry={reload} retrying={store.isLoading} />
        </LoadState>
      ) : !hasJobs ? (
        <LoadState>
          <Spinner accessibilityLabel="Loading your jobs" />
        </LoadState>
      ) : store.isEmpty ? (
        <JobsEmpty
          message="No jobs yet. Jobs you book will show here."
          action={FIND_PROVIDER}
          onRefresh={reload}
        />
      ) : (
        <JobList
          role={ROLE}
          toDoLabel="Requests"
          emptyMessages={EMPTY_MESSAGES}
          emptyActions={{ toDo: FIND_PROVIDER }}
          onOpenJob={openJob}
          onRefresh={reload}
        />
      )}
    </Screen>
  );
});
