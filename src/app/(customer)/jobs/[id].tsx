import { useLocalSearchParams } from 'expo-router';

import { JobScreen } from '@/screens/customer/JobScreen';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "/jobs/<uuid>": one of the customer's jobs.
export default function CustomerJob() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <JobScreen jobId={UUID.test(id) ? id : null} />;
}
