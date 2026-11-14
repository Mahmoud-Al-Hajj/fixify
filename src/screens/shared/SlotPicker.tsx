import { ScrollView, StyleSheet } from 'react-native';

import type { Slot } from '@/api/providers';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { DayChip } from '@/components/ui/DayChip';
import { Typography } from '@/components/ui/Typography';
import {
  formatDay,
  formatDayOfMonth,
  formatDuration,
  formatTimeRange,
  formatWeekdayShort,
} from '@/lib/dateTime';
import { SLOT_DURATIONS, type SlotDay, type SlotDuration } from '@/stores/ProviderProfileStore';
import { theme } from '@/theme/theme';

export interface DurationChipsProps {
  selected: number;
  onSelect: (minutes: SlotDuration) => void;
}

// How long the time being picked lasts: the lengths the slots endpoint takes.
export function DurationChips({ selected, onSelect }: DurationChipsProps) {
  return (
    <ChipRow accessibilityLabel="Visit length" selection="single">
      {SLOT_DURATIONS.map((minutes) => (
        <Chip
          key={minutes}
          label={formatDuration(minutes)}
          selected={selected === minutes}
          selection="single"
          onPress={() => onSelect(minutes)}
        />
      ))}
    </ChipRow>
  );
}

export interface SlotDayPickerProps {
  days: SlotDay[];
  shownDay: SlotDay | null;
  onSelectDay: (date: string) => void;
  selectedStart: string | null;
  // Null where a time can't be booked: the times are shown as plain text.
  onSelect: ((start: string) => void) | null;
}

function slotLabel({ start, end }: Slot): string {
  return formatTimeRange(start, end);
}

function dayLabel({ slots }: SlotDay): string {
  return `${formatDay(slots[0].start)}, ${slots.length} ${slots.length === 1 ? 'time' : 'times'}`;
}

// The times the server offers, a day at a time: the days that have times in
// a row, then the chosen day's times, as the schedule sheet in "Tasker's
// Profile.png" (date first, then its times).
export function SlotDayPicker({
  days,
  shownDay,
  onSelectDay,
  selectedStart,
  onSelect,
}: SlotDayPickerProps) {
  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole="radiogroup"
        contentContainerStyle={styles.days}>
        {days.map((day) => (
          <DayChip
            key={day.date}
            weekday={formatWeekdayShort(day.slots[0].start)}
            day={formatDayOfMonth(day.slots[0].start)}
            selected={day.date === shownDay?.date}
            onPress={() => onSelectDay(day.date)}
            accessibilityLabel={dayLabel(day)}
          />
        ))}
      </ScrollView>
      {shownDay !== null ? (
        <ChipRow
          accessibilityLabel={`Times on ${formatDay(shownDay.slots[0].start)}`}
          // Plain text where a time can't be booked: no choice to make.
          selection={onSelect !== null ? 'single' : 'multiple'}>
          {shownDay.slots.map((slot) =>
            onSelect !== null ? (
              <Chip
                key={slot.start}
                label={slotLabel(slot)}
                selected={selectedStart === slot.start}
                selection="single"
                onPress={() => onSelect(slot.start)}
              />
            ) : (
              <Typography key={slot.start} variant="body" color="text.secondary">
                {slotLabel(slot)}
              </Typography>
            ),
          )}
        </ChipRow>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  days: {
    gap: theme.spacing.sm,
  },
});
