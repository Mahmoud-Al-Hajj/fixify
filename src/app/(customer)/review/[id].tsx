import { useLocalSearchParams } from 'expo-router';

import { uuidParam } from '@/lib/routeParams';
import { ReviewFormScreen } from '@/screens/customer/jobs/ReviewFormScreen';

// "/review/<uuid>": the customer's review of one of their completed jobs.
export default function CustomerReview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReviewFormScreen jobId={uuidParam(id)} />;
}
