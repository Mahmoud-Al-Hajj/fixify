import { useLocalSearchParams } from 'expo-router';

import { positiveIntParam } from '@/lib/routeParams';
import { fromSessionBookingParams, type SessionBookingParams } from '@/lib/sessionBooking';
import { ProviderListScreen } from '@/screens/customer/providers/ProviderListScreen';

// "/providers?categoryId=3", plus intakeSessionId and durationMinutes when
// booking from an intake session. Anything but a positive whole number is no
// trade.
export default function CustomerProviders() {
  const { categoryId, ...params } = useLocalSearchParams<
    { categoryId?: string } & SessionBookingParams
  >();
  const id = positiveIntParam(categoryId);
  return <ProviderListScreen categoryId={id} session={fromSessionBookingParams(params)} />;
}
