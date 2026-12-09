import { useLocalSearchParams } from 'expo-router';

import { uuidParam } from '@/lib/routeParams';
import { JobScreen } from '@/screens/customer/jobs/JobScreen';

// "/jobs/<uuid>": one of the customer's jobs.
export default function CustomerJob() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <JobScreen jobId={uuidParam(id)} />;
}
