import { useLocalSearchParams } from 'expo-router';

import { WorkingHoursTimeScreen } from '@/screens/provider/WorkingHoursTimeScreen';

// "/hours-time?field=start|end": the list a working-hours time is picked from.
export default function ProviderHoursTime() {
  const { field } = useLocalSearchParams<{ field: string }>();
  return <WorkingHoursTimeScreen field={field === 'start' || field === 'end' ? field : null} />;
}
