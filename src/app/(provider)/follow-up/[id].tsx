import { useLocalSearchParams } from 'expo-router';

import { uuidParam } from '@/lib/routeParams';
import { FollowUpFormScreen } from '@/screens/provider/jobs/FollowUpFormScreen';

// "/follow-up/<uuid>": the provider's next visit on a job under way.
export default function ProviderFollowUp() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <FollowUpFormScreen jobId={uuidParam(id)} />;
}
