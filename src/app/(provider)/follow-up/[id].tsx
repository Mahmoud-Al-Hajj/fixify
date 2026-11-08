import { useLocalSearchParams } from 'expo-router';

import { FollowUpFormScreen } from '@/screens/provider/FollowUpFormScreen';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "/follow-up/<uuid>": the provider's next visit on a job under way.
export default function ProviderFollowUp() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <FollowUpFormScreen jobId={UUID.test(id) ? id : null} />;
}
