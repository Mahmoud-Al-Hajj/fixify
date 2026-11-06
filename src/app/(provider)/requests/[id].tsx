import { useLocalSearchParams } from 'expo-router';

import { ProviderJobScreen } from '@/screens/provider/ProviderJobScreen';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "/requests/<uuid>": one job booked with the provider. The customer side
// owns "/jobs", so the provider's path differs.
export default function ProviderJob() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProviderJobScreen jobId={UUID.test(id) ? id : null} />;
}
