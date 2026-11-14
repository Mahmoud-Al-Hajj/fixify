import { useLocalSearchParams } from 'expo-router';

import { uuidParam } from '@/lib/routeParams';
import { QuoteFormScreen } from '@/screens/provider/QuoteFormScreen';

// "/quote/<uuid>": the provider's price for one of their jobs.
export default function ProviderQuote() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <QuoteFormScreen jobId={uuidParam(id)} />;
}
