import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadState } from '@/components/ui/LoadState';
import { Page } from '@/components/ui/Page';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatDuration, formatTimeRange } from '@/lib/dateTime';
import { REQUEST_ACTOR_ROLE, type RequestActorRole } from '@/lib/enums';
import { NOT_ACCEPTING_MESSAGE } from '@/lib/providerText';
import { ChipsSkeleton } from '@/screens/shared/pieces/ChipsSkeleton';
import { SlotFormFooter } from '@/screens/shared/scheduling/SlotFormFooter';
import { SlotDayPicker } from '@/screens/shared/scheduling/SlotPicker';
import { jobStore } from '@/stores/jobs/JobStore';
import { providerJobStore } from '@/stores/provider-jobs/ProviderJobStore';
import { rescheduleFormStore } from '@/stores/jobs/RescheduleFormStore';
import { theme } from '@/theme/theme';

export interface RescheduleScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
  role: RequestActorRole;
}

const CANT_MOVE_MESSAGE = "This visit can't get a new time now.";

// The way out of a time that can't be picked.
const BACK_TO_JOB = { label: 'Back to the job', onPress: () => router.back() };
const OPEN_ACCOUNT = { label: 'Open Account', onPress: () => router.navigate('/profile') };

// Back to the job once the server took the new time; it refetches on focus
// and shows the proposal.
function openCustomerJob(id: string): void {
  router.push({ pathname: '/jobs/[id]', params: { id } });
}

async function propose(): Promise<void> {
  if (await rescheduleFormStore.submit()) {
    router.back();
  }
}

// A new time for the job's next visit, on either side. No design exists, so
// it borrows the slot block of Tasker's Profile (Figma node 24:6002), as the
// follow-up form does. Times come only from the server, at the visit's
// length, inside working hours and the next 7 days.
export const RescheduleScreen = observer(function RescheduleScreen({
  jobId,
  role,
}: RescheduleScreenProps) {
  // The job screen underneath holds this job while the form is open.
  const jobs = role === REQUEST_ACTOR_ROLE.CUSTOMER ? jobStore : providerJobStore;
  const job = jobs.jobFor(jobId);
  // None inside the cancel window, by the phone's clock (the server refuses it too).
  const visit = job !== null && jobs.canProposeTimeNow() ? jobs.nextVisit : null;
  const length = jobs.visitLength;
  // Primitives, so the focus callback stays stable across renders.
  const visitId = visit?.id ?? null;
  const currentStart = visit?.scheduledStart ?? null;
  const providerId = job?.providerId ?? null;

  useFocusEffect(
    useCallback(() => {
      if (
        jobId !== null &&
        visitId !== null &&
        providerId !== null &&
        length !== null &&
        currentStart !== null
      ) {
        void rescheduleFormStore.open({
          jobId,
          visitId,
          providerId,
          durationMinutes: length,
          currentStart,
        });
      }
    }, [jobId, visitId, providerId, length, currentStart]),
  );

  const store = rescheduleFormStore;
  const clash = store.selectedClash;

  if (job === null || visit === null || length === null || !store.isFor(jobId)) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        <LoadState>
          {job === null || visit === null || length === null ? (
            <EmptyState message={CANT_MOVE_MESSAGE} icon="calendar-outline" action={BACK_TO_JOB} />
          ) : (
            <Spinner accessibilityLabel="Loading available times" />
          )}
        </LoadState>
      </Screen>
    );
  }

  if (store.notAccepting) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        <LoadState>
          <EmptyState
            icon="calendar-outline"
            // The provider's way back to accepting is the switch in Account.
            action={role === REQUEST_ACTOR_ROLE.CUSTOMER ? BACK_TO_JOB : OPEN_ACCOUNT}
            message={
              role === REQUEST_ACTOR_ROLE.CUSTOMER
                ? `${job.otherPartyName} isn't accepting new jobs right now, so no new time can be picked.`
                : NOT_ACCEPTING_MESSAGE
            }
          />
        </LoadState>
      </Screen>
    );
  }

  return (
    <Screen
      // The footer pads the bottom inset while it shows.
      edges={store.showsFooter ? ['right', 'left'] : ['right', 'bottom', 'left']}
      background="surface.background">
      <Page
        refreshing={store.pull.isPulling}
        onRefresh={() => store.pull.run(() => store.loadSlots())}>
        <Section title="Current time" variant="card">
          <View style={styles.when}>
            <Typography variant="title" color="text.heading">
              {formatDay(visit.scheduledStart)}
            </Typography>
            <Typography variant="label" color="text.heading">
              {formatTimeRange(visit.scheduledStart, visit.scheduledEnd)}
            </Typography>
          </View>
          <Typography variant="bodySmall" color="textMuted.default">
            The new time keeps the visit&apos;s length, {formatDuration(length)}.{' '}
            {job.otherPartyName} accepts or declines it.
          </Typography>
        </Section>

        <Section title="Pick a new time">
          {store.loadError ? (
            <ErrorState
              message={store.loadError}
              onRetry={() => store.loadSlots()}
              retrying={store.slotsLoading}
            />
          ) : !store.slotsLoaded ? (
            <ChipsSkeleton accessibilityLabel="Loading available times" days />
          ) : store.isSlotsEmpty ? (
            <EmptyState
              message={`No other free time in the next 7 days for a visit of ${formatDuration(length)}.`}
            />
          ) : (
            <SlotDayPicker
              days={store.slotsByDay}
              shownDay={store.shownDay}
              times={store.shownTimes.slots}
              hiddenCount={store.shownTimes.hiddenCount}
              onShowAll={() => store.showAllTimes()}
              onSelectDay={(date) => store.selectDay(date)}
              selectedStart={store.selectedStart}
              onSelect={(start) => store.selectSlot(start)}
              clashingStarts={store.clashingStarts}
            />
          )}
        </Section>
      </Page>

      {store.showsFooter ? (
        <SlotFormFooter
          label="Propose this time"
          error={store.submitError}
          showsButton={store.hasTimes}
          canSubmit={store.hasSelection}
          showsPickHint={store.showsPickHint}
          submitting={store.isSubmitting}
          onSubmit={() => void propose()}
          // Only a customer's times are marked, so this is a customer's job route.
          clash={clash === null ? null : { onOpen: () => openCustomerJob(clash) }}
        />
      ) : null}
    </Screen>
  );
});

const styles = StyleSheet.create({
  when: {
    gap: theme.spacing.xs,
  },
});
