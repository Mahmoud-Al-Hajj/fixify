import { useLocalSearchParams } from 'expo-router';

import { uuidParam } from '@/lib/routeParams';
import { ProviderJobScreen } from '@/screens/provider/jobs/ProviderJobScreen';

// "/requests/<uuid>": one job booked with the provider. The customer side
// owns "/jobs", so the provider's path differs.
export default function ProviderJob() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProviderJobScreen jobId={uuidParam(id)} />;
}
