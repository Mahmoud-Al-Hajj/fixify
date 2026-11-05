import { useLocalSearchParams } from 'expo-router';

import { fromSessionBookingParams, type SessionBookingParams } from '@/lib/sessionBooking';
import { ProviderListScreen } from '@/screens/customer/ProviderListScreen';

// "/providers?categoryId=3", plus intakeSessionId and durationMinutes when
// booking from an intake session. Anything but a positive whole number is no
// trade.
export default function CustomerProviders() {
  const { categoryId, ...params } = useLocalSearchParams<
    { categoryId?: string } & SessionBookingParams
  >();
  const id = categoryId !== undefined && /^[1-9]\d*$/.test(categoryId) ? Number(categoryId) : null;
  return <ProviderListScreen categoryId={id} session={fromSessionBookingParams(params)} />;
}
