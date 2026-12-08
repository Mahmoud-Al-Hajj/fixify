import { useLocalSearchParams } from 'expo-router';

import { parseWeekday } from '@/lib/workingHours';
import { WorkingHoursDayScreen } from '@/screens/provider/hours/WorkingHoursDayScreen';

// "/hours-day?weekday=0…6": one day of the working-hours form.
export default function ProviderHoursDay() {
  const { weekday } = useLocalSearchParams<{ weekday: string }>();
  return <WorkingHoursDayScreen weekday={parseWeekday(weekday)} />;
}
