import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { Notice } from '@/components/ui/Notice';
import { HeaderBand } from '@/components/ui/HeaderBand';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { hoursSummary } from '@/lib/workingHours';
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

// Whether customers can book the provider, and the one way to change it.
// Shown once the server has said which it is; a spinner until the first answer.
const Availability = observer(function Availability() {
  const store = availabilityStore;
  if (store.isAccepting === null) {
    if (store.isLoading) return <Spinner accessibilityLabel="Loading your availability" />;
    return store.error ? <Notice message={store.error} /> : null;
  }
  const accepting = store.isAccepting;
  return (
    <Card variant="flat">
      <View style={styles.availability}>
        <Typography variant="bodyM" color="text.heading">
          {accepting ? "You're taking new jobs" : "Paused: customers can't book you"}
        </Typography>
        <Button
          label={accepting ? 'Pause new jobs' : 'Take new jobs again'}
          variant={accepting ? 'outline' : 'primary'}
          fullWidth
          loading={store.isSaving}
          onPress={() => store.setAccepting(!accepting)}
        />
        {store.saveError ? (
          <Typography variant="bodyM" color="status.error">
            {store.saveError}
          </Typography>
        ) : null}
      </View>
    </Card>
  );
});

// The provider's weekly hours, which decide the times customers can book.
// Shown once the profile has loaded; Availability above covers loading and
// errors. Pressing it opens the form.
const WorkingHours = observer(function WorkingHours() {
  const hours = availabilityStore.workingHours;
  if (hours === null) return null;
  const summary = hoursSummary(hours);
  return (
    <Card
      variant="flat"
      onPress={() => router.push('/hours')}
      accessibilityLabel={`Working hours: ${summary}. Change`}>
      <View style={styles.hours}>
        <View style={styles.grow}>
          <Typography variant="bodyM" color="text.heading">
            Working hours
          </Typography>
          <Typography
            variant="bodyM"
            color={hours.length === 0 ? 'status.error' : 'textMuted.default'}>
            {summary}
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

// Below the jobs: the provider's own reviews, then their profile, which holds
// Log out. Shown in every state, including a failed first load, so Log out
// stays reachable.
const Footer = observer(function Footer() {
  return (
    <View style={styles.footer}>
      <Button
        label="Your reviews"
        variant="outlinePrimary"
        leftIcon={<Icon name="star-outline" color="primary.default" />}
        fullWidth
        onPress={() => router.push('/reviews')}
      />
      <Button
        label="Your profile"
        variant="outlinePrimary"
        leftIcon={<Icon name="person-outline" color="primary.default" />}
        fullWidth
        onPress={() => router.push('/profile')}
      />
      {authStore.error ? <Notice message={authStore.error} /> : null}
    </View>
  );
});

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
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        {band}
        <View style={styles.state}>
          {store.error ? (
            <ErrorState message={store.error} onRetry={reload} retrying={store.isLoading} />
          ) : (
            <Spinner accessibilityLabel="Loading your jobs" />
          )}
        </View>
        <Footer />
      </Screen>
    );
  }

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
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
            <Availability />
            <WorkingHours />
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
        ListFooterComponent={<Footer />}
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
  availability: {
    gap: theme.spacing.sm,
  },
  hours: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  grow: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  footer: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.lg,
  },
});
