import { useLocalSearchParams } from 'expo-router';

import { ReviewFormScreen } from '@/screens/customer/ReviewFormScreen';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "/review/<uuid>": the customer's review of one of their completed jobs.
export default function CustomerReview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReviewFormScreen jobId={UUID.test(id) ? id : null} />;
}
