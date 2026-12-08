import { useLocalSearchParams } from 'expo-router';

import { uuidParam } from '@/lib/routeParams';
import { DeclineReturnScreen } from '@/screens/provider/jobs/DeclineReturnScreen';

// "/decline/<uuid>": the provider declines a return visit, with a reason.
export default function ProviderDecline() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DeclineReturnScreen jobId={uuidParam(id)} />;
}
