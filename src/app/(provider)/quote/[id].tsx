import { useLocalSearchParams } from 'expo-router';

import { QuoteFormScreen } from '@/screens/provider/QuoteFormScreen';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "/quote/<uuid>": the provider's price for one of their jobs.
export default function ProviderQuote() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <QuoteFormScreen jobId={UUID.test(id) ? id : null} />;
}
