import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { Notice } from '@/components/ui/Notice';
import { HeaderBand } from '@/components/ui/HeaderBand';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { StatusStamp } from '@/components/ui/StatusStamp';
import { Typography } from '@/components/ui/Typography';
import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { JobCard } from '@/screens/shared/JobCard';
import { authStore } from '@/stores/AuthStore';
import { availabilityStore } from '@/stores/AvailabilityStore';
import { jobsStore, type JobGroupKey } from '@/stores/JobsStore';
import { notificationsStore } from '@/stores/NotificationsStore';
import { theme } from '@/theme/theme';

const ROLE = REQUEST_ACTOR_ROLE.PROVIDER;

const GROUP_TITLES: Record<JobGroupKey, string> = {
  toDo: 'To do',
  booked: 'Booked',
  past: 'Past',
};

function reload(): void {
  jobsStore.load(ROLE);
  availabilityStore.load();
  void notificationsStore.load();
}

// A warning, shown only while the provider is paused: customers can't book
// them. The switch lives on their profile, so pressing this opens it. Nothing
// shows while they are taking jobs; a spinner until the first answer.
const PausedNotice = observer(function PausedNotice() {
  const store = availabilityStore;
  if (store.isAccepting === null) {
    if (store.isLoading) return <Spinner accessibilityLabel="Loading your availability" />;
    return store.error ? <Notice message={store.error} /> : null;
  }
  if (store.isAccepting) return null;
  return (
    <Card
      variant="flat"
      onPress={() => router.navigate('/profile')}
      accessibilityLabel="Closed: customers can't book you. Open your profile to change it">
      <View style={styles.paused}>
        <StatusStamp tone="closed" label="Closed" />
        <View style={styles.grow}>
          <Typography variant="bodyM" color="text.heading">
            {"Customers can't book you"}
          </Typography>
        </View>
        <Icon name="chevron-forward" color="textMuted.default" />
      </View>
    </Card>
  );
});

// Module-level, so the memoised cards get the same callback every render.
function openJob(jobId: string): void {
  router.push({ pathname: '/requests/[id]', params: { id: jobId } });
}

// The provider's home. No provider design exists, so it borrows the
// customer's: Home's blue band with their name and counts first ("Home
// (1).png"), then their jobs as status-banded cards grouped To do / Booked /
// Past ("Scheduled appointments with tasker.png"). The band's bell opens
// notifications. Fetched again on every visit and on pull. A card opens the
// job.
export const ProviderHomeScreen = observer(function ProviderHomeScreen() {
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
  const { counts } = store;
  const band = (
    <HeaderBand
      title={authStore.user?.fullName ?? ''}
      subtitle="Your jobs"
      bell={{
        hasUnread: notificationsStore.hasUnread,
        onPress: () => router.push('/activity'),
      }}
      stats={
        hasJobs
          ? [
              { value: String(counts.toDo), label: 'To do' },
              { value: String(counts.booked), label: 'Booked' },
              { value: String(counts.completed), label: 'Completed' },
            ]
          : []
      }
    />
  );

  if (!hasJobs) {
    return (
      <Screen edges={['right', 'left']} background="surface.background">
        {band}
        <View style={styles.state}>
          {store.error ? (
            <ErrorState message={store.error} onRetry={reload} retrying={store.isLoading} />
          ) : (
            <Spinner accessibilityLabel="Loading your jobs" />
          )}
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['right', 'left']} background="surface.background">
      {band}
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
          <View style={styles.header}>
            <PausedNotice />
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
  // With the list's own gap, puts a section's title spacing.lg below the
  // card above it.
  sectionTitle: {
    paddingTop: theme.spacing.md,
  },
  empty: {
    paddingTop: theme.spacing.xl,
  },
  header: {
    gap: theme.spacing.sm,
  },
  paused: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  grow: {
    flex: 1,
    gap: theme.spacing.xs,
  },
});
