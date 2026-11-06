import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Link } from '@/components/ui/Link';
import { Notice } from '@/components/ui/Notice';
import { ProfileHeader } from '@/components/ui/ProfileHeader';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { JobCard } from '@/screens/shared/JobCard';
import { authStore } from '@/stores/AuthStore';
import { jobsStore, type JobGroupKey } from '@/stores/JobsStore';
import { theme } from '@/theme/theme';

const ROLE = REQUEST_ACTOR_ROLE.PROVIDER;

const GROUP_TITLES: Record<JobGroupKey, string> = {
  toDo: 'To do',
  booked: 'Booked',
  past: 'Past',
};

function reload(): void {
  jobsStore.load(ROLE);
}

// Module-level, so the memoised cards get the same callback every render.
function openJob(jobId: string): void {
  router.push({ pathname: '/requests/[id]', params: { id: jobId } });
}

// Log out stays reachable in every state, including a failed first load.
const LogOut = observer(function LogOut() {
  return (
    <View style={styles.footer}>
      {authStore.error ? <Notice message={authStore.error} /> : null}
      <Link label="Log out" variant="muted" onPress={() => authStore.logout()} />
    </View>
  );
});

// The provider's home. No provider design exists, so it borrows the
// customer's: a profile card with their counts first ("Tasker's
// Profile.png"), then their jobs as status-banded cards grouped To do /
// Booked / Past ("Scheduled appointments with tasker.png"). Fetched again on
// every visit and on pull. A card opens the job.
export const ProviderHomeScreen = observer(function ProviderHomeScreen() {
  useFocusEffect(useCallback(reload, []));

  const store = jobsStore;
  // Until load() runs on focus, the store may still hold the other side.
  const hasJobs = store.role === ROLE && store.hasLoaded;

  if (!hasJobs) {
    return (
      <Screen background="surface.background">
        <View style={styles.state}>
          {store.error ? (
            <ErrorState message={store.error} onRetry={reload} retrying={store.isLoading} />
          ) : (
            <Spinner accessibilityLabel="Loading your jobs" />
          )}
        </View>
        <LogOut />
      </Screen>
    );
  }

  const { counts } = store;

  return (
    <Screen background="surface.background">
      <SectionList
        sections={store.groups}
        keyExtractor={(job) => job.id}
        renderItem={({ item }) => <JobCard job={item} role={ROLE} onPress={openJob} />}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionTitle}>
            <Typography variant="heading6Semibold" color="text.heading">
              {GROUP_TITLES[section.key]}
            </Typography>
          </View>
        )}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        refreshing={store.isLoading}
        onRefresh={reload}
        ListHeaderComponent={
          <View style={styles.top}>
            <ProfileHeader
              name={authStore.user?.fullName ?? ''}
              subtitle={null}
              stats={[
                { value: String(counts.toDo), label: 'To do' },
                { value: String(counts.booked), label: 'Booked' },
                { value: String(counts.completed), label: 'Completed' },
              ]}
            />
            {store.error ? <Notice message={store.error} /> : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <EmptyState
              icon="clipboard-outline"
              message="No requests yet. Customers who book you will show up here."
            />
          </View>
        }
        ListFooterComponent={<LogOut />}
      />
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
  top: {
    gap: theme.spacing.sm,
  },
  // With the list's own gap, puts a section's title spacing.lg below the
  // card above it.
  sectionTitle: {
    paddingTop: theme.spacing.md,
  },
  empty: {
    paddingTop: theme.spacing.xl,
  },
  footer: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.lg,
  },
});
