import { useLocalSearchParams } from 'expo-router';

import { parseWeekday } from '@/lib/workingHours';
import { WorkingHoursTimeScreen } from '@/screens/provider/hours/WorkingHoursTimeScreen';

// "/hours-time?field=start|end[&weekday=0…6]": the list a working-hours time
// is picked from; with a weekday, that day's time, else the shared one.
export default function ProviderHoursTime() {
  const { field, weekday } = useLocalSearchParams<{ field: string; weekday?: string }>();
  return (
    <WorkingHoursTimeScreen
      field={field === 'start' || field === 'end' ? field : null}
      weekday={weekday === undefined ? undefined : parseWeekday(weekday)}
    />
  );
}
