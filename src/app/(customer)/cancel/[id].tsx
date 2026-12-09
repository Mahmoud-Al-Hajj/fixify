import { useLocalSearchParams } from 'expo-router';

import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { uuidParam } from '@/lib/routeParams';
import { CancelScreen } from '@/screens/shared/cancel/CancelScreen';

// "/cancel/<uuid>": the customer cancels one of their jobs, with a reason.
export default function CustomerCancel() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CancelScreen jobId={uuidParam(id)} role={REQUEST_ACTOR_ROLE.CUSTOMER} />;
}
