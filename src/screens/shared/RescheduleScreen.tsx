import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Footer } from '@/components/ui/Footer';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatDuration, formatTimeRange } from '@/lib/dateTime';
import { REQUEST_ACTOR_ROLE, type RequestActorRole } from '@/lib/enums';
import { ChipsSkeleton } from '@/screens/shared/ChipsSkeleton';
import { SlotDayPicker } from '@/screens/shared/SlotPicker';
import { jobStore } from '@/stores/JobStore';
import { providerJobStore } from '@/stores/ProviderJobStore';
import { rescheduleFormStore } from '@/stores/RescheduleFormStore';
import { theme } from '@/theme/theme';

export interface RescheduleScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
  role: RequestActorRole;
}

const CANT_MOVE_MESSAGE = "This visit can't get a new time now. Go back to see the job.";

// Back to the job once the server took the new time; it refetches on focus
// and shows the proposal.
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
  const job = jobs.isOpen(jobId) ? jobs.job : null;
  const visit = job !== null && jobs.canProposeTime ? jobs.nextVisit : null;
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

  if (job === null || visit === null || length === null || !store.isFor(jobId)) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        <LoadState>
          {job === null || visit === null || length === null ? (
            <EmptyState message={CANT_MOVE_MESSAGE} />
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
            message={
              role === REQUEST_ACTOR_ROLE.CUSTOMER
                ? `${job.otherPartyName} isn't taking new jobs right now, so no new time can be picked.`
                : "You've paused new jobs. Turn availability back on in Account to pick a new time."
            }
          />
        </LoadState>
      </Screen>
    );
  }

  // Outside hasTimes: a refused time can leave no times to pick.
  const showFooter = store.submitError !== null || store.hasTimes;

  return (
    <Screen
      // The footer pads the bottom inset while it shows.
      edges={showFooter ? ['right', 'left'] : ['right', 'bottom', 'left']}
      background="surface.background">
      <Page
        refreshing={store.pull.isPulling}
        onRefresh={() => store.pull.run(() => store.loadSlots())}>
        <Section title="Current time" variant="card">
          <View style={styles.when}>
            <Typography variant="title" color="text.heading">
              {formatDay(visit.scheduledStart)}
            </Typography>
            <Typography variant="label" color="text.secondary">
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
              onSelectDay={(date) => store.selectDay(date)}
              selectedStart={store.selectedStart}
              onSelect={(start) => store.selectSlot(start)}
            />
          )}
        </Section>
      </Page>

      {showFooter ? (
        <Footer>
          {store.submitError !== null ? <Notice message={store.submitError} /> : null}
          {store.hasTimes ? (
            <Button
              label="Propose this time"
              fullWidth
              disabled={store.selectedSlot === null}
              loading={store.isSubmitting}
              onPress={() => void propose()}
            />
          ) : null}
          {store.hasTimes && store.selectedSlot === null ? (
            <Typography variant="body" color="textMuted.default" align="center">
              Pick a time above.
            </Typography>
          ) : null}
        </Footer>
      ) : null}
    </Screen>
  );
});

const styles = StyleSheet.create({
  when: {
    gap: theme.spacing.xs,
  },
});
