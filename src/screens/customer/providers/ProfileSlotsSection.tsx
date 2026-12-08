import { observer } from 'mobx-react-lite';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Section } from '@/components/ui/Section';
import { Typography } from '@/components/ui/Typography';
import { formatDuration } from '@/lib/dateTime';
import { ChipsSkeleton } from '@/screens/shared/pieces/ChipsSkeleton';
import { DurationChips, SlotDayPicker } from '@/screens/shared/scheduling/SlotPicker';
import { providerProfileStore } from '@/stores/booking/ProviderProfileStore';
import { theme } from '@/theme/theme';

export interface ProfileSlotsSectionProps {
  // Set when the length is fixed (an intake session, or a retime).
  fixedDuration: number | null;
  // Times can be chosen only where they can be booked.
  canBook: boolean;
  // The job whose time is being changed, so its own time isn't marked.
  ownJobId: string | null;
}

// The provider's free times for a job of the chosen length, by day.
export const ProfileSlotsSection = observer(function ProfileSlotsSection({
  fixedDuration,
  canBook,
  ownJobId,
}: ProfileSlotsSectionProps) {
  const store = providerProfileStore;
  return (
    <Section title="Available times">
      {fixedDuration !== null ? (
        <Typography variant="body" color="textMuted.default">
          Times for a job of {formatDuration(fixedDuration)}
        </Typography>
      ) : (
        <View style={styles.section}>
          <Typography variant="body" color="textMuted.default">
            How long is the job?
          </Typography>
          <DurationChips
            selected={store.durationMinutes}
            onSelect={(minutes) => store.setDuration(minutes)}
          />
        </View>
      )}
      {store.notAccepting ? (
        <EmptyState message="Not accepting new jobs right now." />
      ) : store.slotsError ? (
        <ErrorState
          message={store.slotsError}
          onRetry={() => store.refresh()}
          retrying={store.slotsLoading}
        />
      ) : !store.slotsLoaded ? (
        <ChipsSkeleton accessibilityLabel="Loading available times" days />
      ) : store.isSlotsEmpty ? (
        <EmptyState
          message={`No free time in the next 7 days for a job of ${formatDuration(store.durationMinutes)}.`}
        />
      ) : (
        <SlotDayPicker
          days={store.slotsByDay}
          shownDay={store.shownDay}
          times={store.shownTimes.slots}
          hiddenCount={store.shownTimes.hiddenCount}
          onShowAll={() => store.showAllTimes()}
          onSelectDay={(date) => store.selectDay(date)}
          selectedStart={store.selectedSlotStart}
          onSelect={canBook ? (start) => store.selectSlot(start) : null}
          clashingStarts={store.clashingStarts(ownJobId)}
        />
      )}
    </Section>
  );
});

const styles = StyleSheet.create({
  section: {
    gap: theme.spacing.sm,
  },
});
