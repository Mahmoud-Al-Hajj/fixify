import { useLocalSearchParams } from 'expo-router';

import { PartsFormScreen } from '@/screens/provider/PartsFormScreen';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "/parts/<uuid>": the provider's parts list for one of their jobs.
export default function ProviderParts() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PartsFormScreen jobId={UUID.test(id) ? id : null} />;
}
