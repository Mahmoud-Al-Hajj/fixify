import { router } from 'expo-router';

import { ListRow } from '@/components/ui/ListRow';
import { timeLabel } from '@/lib/workingHours';

export interface HoursTimeRowProps {
  field: 'start' | 'end';
  label: string;
  time: string;
  // The day whose window this is; left out for the window every day shares.
  weekday?: number;
}

// One working-hours time, opening the list it is picked from; a row as on the
// Account (P4). Used by the week's form and a single day's.
export function HoursTimeRow({ field, label, time, weekday }: HoursTimeRowProps) {
  const params = weekday === undefined ? { field } : { field, weekday: String(weekday) };
  return (
    <ListRow
      leadingIcon="time-outline"
      title={label}
      value={timeLabel(time)}
      actionLabel="Change"
      onPress={() => router.push({ pathname: '/hours-time', params })}
      accessibilityLabel={`${label}, ${timeLabel(time)}. Change`}
    />
  );
}
