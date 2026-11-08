import { StyleSheet, View } from 'react-native';

import type { Slot } from '@/api/providers';
import { Chip } from '@/components/ui/Chip';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatDuration, formatTime } from '@/lib/dateTime';
import { SLOT_DURATIONS, type SlotDay, type SlotDuration } from '@/stores/ProviderProfileStore';
import { theme } from '@/theme/theme';

export interface DurationChipsProps {
  selected: number;
  onSelect: (minutes: SlotDuration) => void;
}

// How long the time being picked lasts: the lengths the slots endpoint takes.
export function DurationChips({ selected, onSelect }: DurationChipsProps) {
  return (
    <View style={styles.wrap}>
      {SLOT_DURATIONS.map((minutes) => (
        <Chip
          key={minutes}
          label={formatDuration(minutes)}
          selected={selected === minutes}
          selection="single"
          onPress={() => onSelect(minutes)}
        />
      ))}
    </View>
  );
}

export interface SlotDayListProps {
  days: SlotDay[];
  selectedStart: string | null;
  // Null where a time can't be booked: the times are shown as plain text.
  onSelect: ((start: string) => void) | null;
}

function slotLabel({ start, end }: Slot): string {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

// The times the server offers, grouped by day (Figma node 24:6002).
export function SlotDayList({ days, selectedStart, onSelect }: SlotDayListProps) {
  return (
    <>
      {days.map((day) => (
        <View key={day.date} style={styles.group}>
          <Typography variant="captionL" color="text.heading">
            {formatDay(day.slots[0].start)}
          </Typography>
          <View style={styles.wrap}>
            {day.slots.map((slot) =>
              onSelect !== null ? (
                <Chip
                  key={slot.start}
                  label={slotLabel(slot)}
                  selected={selectedStart === slot.start}
                  selection="single"
                  onPress={() => onSelect(slot.start)}
                />
              ) : (
                <Typography key={slot.start} variant="bodyM" color="text.secondary">
                  {slotLabel(slot)}
                </Typography>
              ),
            )}
          </View>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: theme.spacing.xs,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
});
