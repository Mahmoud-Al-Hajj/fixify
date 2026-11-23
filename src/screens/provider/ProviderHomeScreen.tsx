import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon, type IconName } from '@/components/ui/Icon';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { HeaderBand } from '@/components/ui/HeaderBand';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { NOT_ACCEPTING_MESSAGE, todaySummary } from '@/lib/providerText';
import { JobList } from '@/screens/shared/JobList';
import { JobsEmpty } from '@/screens/shared/JobsEmpty';
import { ListSkeleton } from '@/screens/shared/ListSkeleton';
import { UpNextCard } from '@/screens/shared/UpNextCard';
import { authStore } from '@/stores/AuthStore';
import { availabilityStore, type BookingBlock } from '@/stores/AvailabilityStore';
import { jobsStore, type JobGroupKey } from '@/stores/JobsStore';
import { notificationsStore } from '@/stores/NotificationsStore';
import { theme } from '@/theme/theme';

const ROLE = REQUEST_ACTOR_ROLE.PROVIDER;

const EMPTY_MESSAGES: Omit<Record<JobGroupKey, string>, 'toDo'> = {
  waiting: 'No quotes waiting on a customer.',
  booked: 'Nothing booked yet.',
  past: 'No past jobs yet.',
};

function reload(): Promise<unknown> {
  return Promise.all([jobsStore.load(ROLE), availabilityStore.load(), notificationsStore.load()]);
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
      accessibilityLabel={`${NOT_ACCEPTING_MESSAGE} Open your profile to change it`}>
      <View style={styles.paused}>
        <View style={styles.grow}>
          <Typography variant="body" color="text.heading">
            {NOT_ACCEPTING_MESSAGE}
          </Typography>
        </View>
        <Icon name="chevron-forward" color="textMuted.default" />
      </View>
    </Card>
  );
});

interface SetupCardProps {
  icon: IconName;
  message: string;
  href: '/area' | '/hours';
}

function SetupCard({ icon, message, href }: SetupCardProps) {
  return (
    <Card variant="flat" onPress={() => router.push(href)} accessibilityLabel={message}>
      <View style={styles.paused}>
        <Icon name={icon} color="primary.default" />
        <View style={styles.grow}>
          <Typography variant="body" color="text.heading">
            {message}
          </Typography>
        </View>
        <Icon name="chevron-forward" color="textMuted.default" />
      </View>
    </Card>
  );
}

// Each shown only once the profile says it is missing: with no district a
// customer searching a district can't find this provider; with no hours there
// are no times to book. District first: without it they aren't found at all.
const SetupPrompts = observer(function SetupPrompts() {
  const store = availabilityStore;
  if (store.profile === null) return null;
  return (
    <>
      {store.profile.area === null ? (
        <SetupCard
          icon="location-outline"
          message="Set your district so customers can find you"
          href="/area"
        />
      ) : null}
      {store.hoursMissing ? (
        <SetupCard
          icon="time-outline"
          message="Set your working hours so customers can book you"
          href="/hours"
        />
      ) : null}
    </>
  );
});

const BLOCKED_COPY: Record<BookingBlock, string> = {
  // The card above already says the provider isn't accepting new jobs.
  paused: "Customers can't book you right now.",
  setup: 'Finish the steps above so customers can book you.',
};

// The second sentence of an empty message: who will show up here, or why
// nobody can yet.
function whoBooks(): string {
  const block = availabilityStore.bookingBlock;
  return block === null ? 'Customers who book you will show up here.' : BLOCKED_COPY[block];
}

// Module-level, so the memoised cards get the same callback every render.
function openJob(jobId: string): void {
  router.push({ pathname: '/requests/[id]', params: { id: jobId } });
}

// The provider's home. No provider design exists, so it borrows the
// customer's: Home's blue band with their name first ("Home (1).png"), then
// their jobs as status-banded cards under To do / Booked / Past tabs, which
// carry the counts ("Scheduled appointments with tasker.png"). Under the name,
// today's visits and the requests to answer, once there are jobs. The band's
// bell opens notifications. Fetched again on every visit and on pull. A card opens the
// job.
export const ProviderHomeScreen = observer(function ProviderHomeScreen() {
  useFocusEffect(
    useCallback(() => {
      void reload();
      // Light icons on the blue band, only while this screen is showing.
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  const store = jobsStore;
  const hasJobs = store.hasJobsFor(ROLE);
  // Today's visit under way or next, read on each render (the phone's date).
  const nextVisit = store.nextVisitOn();
  const band = (
    <HeaderBand
      title={authStore.user?.fullName ?? ''}
      subtitle={
        hasJobs && !store.isEmpty
          ? todaySummary(store.visitsOn(), store.yourTurnCount)
          : 'Your jobs'
      }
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
        {store.error ? (
          <LoadState>
            <ErrorState message={store.error} onRetry={reload} retrying={store.isLoading} />
          </LoadState>
        ) : (
          <ListSkeleton accessibilityLabel="Loading your jobs" />
        )}
      </Screen>
    );
  }

  if (store.isEmpty) {
    return (
      <Screen edges={['right', 'left']} background="surface.background">
        {band}
        <JobsEmpty message={`No jobs yet. ${whoBooks()}`} onRefresh={reload}>
          <PausedNotice />
          <SetupPrompts />
        </JobsEmpty>
      </Screen>
    );
  }

  return (
    <Screen edges={['right', 'left']} background="surface.background">
      {band}
      <JobList
        role={ROLE}
        toDoLabel="To do"
        emptyMessages={{ ...EMPTY_MESSAGES, toDo: `No new requests. ${whoBooks()}` }}
        onOpenJob={openJob}
        onRefresh={reload}>
        {nextVisit !== null ? (
          <UpNextCard
            job={nextVisit}
            role={ROLE}
            late={store.isRunningLate(nextVisit)}
            onPress={openJob}
          />
        ) : null}
        <PausedNotice />
        <SetupPrompts />
      </JobList>
    </Screen>
  );
});

const styles = StyleSheet.create({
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
