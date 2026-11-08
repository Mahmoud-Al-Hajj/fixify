import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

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
import { JobTabs } from '@/screens/shared/JobTabs';
import { authStore } from '@/stores/AuthStore';
import { availabilityStore } from '@/stores/AvailabilityStore';
import { jobsStore, type JobGroupKey } from '@/stores/JobsStore';
import { notificationsStore } from '@/stores/NotificationsStore';
import { theme } from '@/theme/theme';

const ROLE = REQUEST_ACTOR_ROLE.PROVIDER;

const EMPTY_MESSAGES: Record<JobGroupKey, string> = {
  toDo: 'No new requests. Customers who book you will show up here.',
  booked: 'Nothing booked yet.',
  past: 'No past jobs yet.',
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

// Shown only once the profile says no district is set: until then a customer
// searching a district can't find this provider.
const AreaPrompt = observer(function AreaPrompt() {
  const profile = availabilityStore.profile;
  if (profile === null || profile.area !== null) return null;
  return (
    <Card
      variant="flat"
      onPress={() => router.push('/area')}
      accessibilityLabel="Set your district so customers can find you">
      <View style={styles.paused}>
        <Icon name="location-outline" color="primary.default" />
        <View style={styles.grow}>
          <Typography variant="bodyM" color="text.heading">
            Set your district so customers can find you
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
// customer's: Home's blue band with their name first ("Home (1).png"), then
// their jobs as status-banded cards under To do / Booked / Past tabs, which
// carry the counts ("Scheduled appointments with tasker.png"). The band's bell opens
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
  const band = (
    <HeaderBand
      title={authStore.user?.fullName ?? ''}
      subtitle="Your jobs"
      bell={{
        hasUnread: notificationsStore.hasUnread,
        onPress: () => router.push('/activity'),
      }}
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
      <View style={styles.header}>
        <PausedNotice />
        <AreaPrompt />
        {store.error ? <Notice message={store.error} /> : null}
        <JobTabs toDoLabel="To do" />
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
            <EmptyState icon="clipboard-outline" message={EMPTY_MESSAGES[store.selectedGroup]} />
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
  empty: {
    paddingTop: theme.spacing.xl,
  },
  // Fixed above the list, so the tabs stay in reach while it scrolls.
  header: {
    gap: theme.spacing.sm,
    paddingTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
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
