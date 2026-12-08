import { useLocalSearchParams } from 'expo-router';

import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { uuidParam } from '@/lib/routeParams';
import { CancelScreen } from '@/screens/shared/cancel/CancelScreen';

// "/cancel-job/<uuid>": the provider cancels a booked job, with a reason.
export default function ProviderCancel() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CancelScreen jobId={uuidParam(id)} role={REQUEST_ACTOR_ROLE.PROVIDER} />;
}
