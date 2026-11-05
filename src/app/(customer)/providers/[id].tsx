import { useLocalSearchParams } from 'expo-router';

import { fromSessionBookingParams, type SessionBookingParams } from '@/lib/sessionBooking';
import { ProviderProfileScreen } from '@/screens/customer/ProviderProfileScreen';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "/providers/<uuid>?categoryId=3". The trade is the one the customer searched;
// a profile opened without it shows no trade price in its header. A session
// booking adds intakeSessionId and durationMinutes.
export default function CustomerProviderProfile() {
  const { id, categoryId, ...params } = useLocalSearchParams<
    { id: string; categoryId?: string } & SessionBookingParams
  >();
  const trade =
    categoryId !== undefined && /^[1-9]\d*$/.test(categoryId) ? Number(categoryId) : null;
  return (
    <ProviderProfileScreen
      providerId={UUID.test(id) ? id : null}
      categoryId={trade}
      session={fromSessionBookingParams(params)}
    />
  );
}
