import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';

import { EmptyState, type EmptyStateAction } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadState } from '@/components/ui/LoadState';
import { Page } from '@/components/ui/Page';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { formatDuration } from '@/lib/dateTime';
import { NOT_ACCEPTING_MESSAGE } from '@/lib/providerText';
import { ChipsSkeleton } from '@/screens/shared/pieces/ChipsSkeleton';
import { SlotFormFooter } from '@/screens/shared/scheduling/SlotFormFooter';
import { DurationChips, NO_CLASHES, SlotDayPicker } from '@/screens/shared/scheduling/SlotPicker';
import { followUpFormStore } from '@/stores/provider-jobs/FollowUpFormStore';
import {
  providerJobStore,
  REQUEST_NOT_FOUND_MESSAGE,
} from '@/stores/provider-jobs/ProviderJobStore';

const OPEN_ACCOUNT: EmptyStateAction = {
  label: 'Open Account',
  onPress: () => router.navigate('/profile'),
};

export interface FollowUpFormScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
}

// Back to the job once the server booked the visit; it refetches on focus.
async function book(): Promise<void> {
  if (await followUpFormStore.submit()) {
    router.back();
  }
}

// The next visit on a job under way. No provider design exists, so it borrows
// the slot block of Tasker's Profile (Figma node 24:6002). Times come only
// from the server, so they are inside working hours and the next 7 days.
export const FollowUpFormScreen = observer(function FollowUpFormScreen({
  jobId,
}: FollowUpFormScreenProps) {
  // The job screen underneath holds this job while the form is open.
  const providerId = providerJobStore.jobFor(jobId)?.providerId ?? null;

  useFocusEffect(
    useCallback(() => {
      if (jobId !== null && providerId !== null) {
        void followUpFormStore.open(jobId, providerId);
      }
    }, [jobId, providerId]),
  );

  const store = followUpFormStore;

  if (jobId === null || providerId === null || store.jobId !== jobId || store.notAccepting) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        <LoadState>
          {jobId === null || providerId === null ? (
            <EmptyState message={REQUEST_NOT_FOUND_MESSAGE} />
          ) : store.jobId !== jobId ? (
            <Spinner accessibilityLabel="Loading available times" />
          ) : (
            // The way back to accepting is the switch in Account.
            <EmptyState message={NOT_ACCEPTING_MESSAGE} action={OPEN_ACCOUNT} />
          )}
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
        <Section title="Next visit">
          <Typography variant="body" color="textMuted.default">
            Booking this finishes the current visit. You&apos;ll start the new one when you come
            back.
          </Typography>
          {/* A field label, as TextInput's. */}
          <Typography variant="labelSmall" color="text.primary">
            How long is the visit?
          </Typography>
          <DurationChips
            selected={store.durationMinutes}
            onSelect={(minutes) => store.setDuration(minutes)}
          />
        </Section>

        <Section title="Available times">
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
              message={`No free time in the next 7 days for a visit of ${formatDuration(store.durationMinutes)}.`}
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
              clashingStarts={NO_CLASHES}
            />
          )}
        </Section>
      </Page>

      {store.showsFooter ? (
        <SlotFormFooter
          label="Book this visit"
          error={store.submitError}
          showsButton={store.hasTimes}
          canSubmit={store.hasSelection}
          showsPickHint={store.showsPickHint}
          submitting={store.isSubmitting}
          onSubmit={() => void book()}
          // The provider's own picker: the server marks only a customer's clashes.
          clash={null}
        />
      ) : null}
    </Screen>
  );
});
