import { useLocalSearchParams } from 'expo-router';

import { ProviderListScreen } from '@/screens/customer/ProviderListScreen';

// "/providers?categoryId=3". Anything but a positive whole number is no trade.
export default function CustomerProviders() {
  const { categoryId } = useLocalSearchParams<{ categoryId?: string }>();
  const id = categoryId !== undefined && /^[1-9]\d*$/.test(categoryId) ? Number(categoryId) : null;
  return <ProviderListScreen categoryId={id} />;
}
