import { useLocalSearchParams } from 'expo-router';

import { uuidParam } from '@/lib/routeParams';
import { PartsFormScreen } from '@/screens/provider/jobs/PartsFormScreen';

// "/parts/<uuid>": the provider's parts list for one of their jobs.
export default function ProviderParts() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PartsFormScreen jobId={uuidParam(id)} />;
}
