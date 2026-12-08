import { useLocalSearchParams } from 'expo-router';

import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { uuidParam } from '@/lib/routeParams';
import { RescheduleScreen } from '@/screens/shared/scheduling/RescheduleScreen';

// "/new-time/<uuid>": the customer proposes a new time for the job's next visit.
export default function CustomerNewTime() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RescheduleScreen jobId={uuidParam(id)} role={REQUEST_ACTOR_ROLE.CUSTOMER} />;
}
