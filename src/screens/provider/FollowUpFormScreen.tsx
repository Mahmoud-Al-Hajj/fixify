import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { formatDuration } from '@/lib/dateTime';
import { DurationChips, SlotDayPicker } from '@/screens/shared/SlotPicker';
import { followUpFormStore } from '@/stores/FollowUpFormStore';
import { providerJobStore, REQUEST_NOT_FOUND_MESSAGE } from '@/stores/ProviderJobStore';
import { theme } from '@/theme/theme';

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
  const providerId = providerJobStore.isOpen(jobId)
    ? (providerJobStore.job?.providerId ?? null)
    : null;

  useFocusEffect(
    useCallback(() => {
      if (jobId !== null && providerId !== null) {
        followUpFormStore.open(jobId, providerId);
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
            <EmptyState message="You've paused new jobs. Turn availability back on in Account to book a follow-up." />
          )}
        </LoadState>
      </Screen>
    );
  }

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={store.pull.isPulling}
            onRefresh={() => store.pull.run(() => store.loadSlots())}
          />
        }>
        <Section title="Next visit">
          <Typography variant="bodyM" color="textMuted.default">
            Booking this finishes the current visit. You&apos;ll start the new one when you come
            back.
          </Typography>
          <Typography variant="bodyM" color="textMuted.default">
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
            <Spinner accessibilityLabel="Loading available times" />
          ) : store.isSlotsEmpty ? (
            <EmptyState
              message={`No free time in the next 7 days for a visit of ${formatDuration(store.durationMinutes)}.`}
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
      </ScrollView>

      {/* Outside hasTimes: a refused booking can leave no times to pick. */}
      {store.submitError !== null || store.hasTimes ? (
        <View style={styles.footer}>
          {store.submitError !== null ? <Notice message={store.submitError} /> : null}
          {store.hasTimes ? (
            <Button
              label="Book this visit"
              fullWidth
              disabled={store.selectedSlot === null}
              loading={store.isSubmitting}
              onPress={() => void book()}
            />
          ) : null}
          {store.hasTimes && store.selectedSlot === null ? (
            <Typography variant="bodyM" color="textMuted.default" align="center">
              Pick a time above.
            </Typography>
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
});

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.sm,
  },
});
