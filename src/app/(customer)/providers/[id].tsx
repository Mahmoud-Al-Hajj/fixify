import { useLocalSearchParams } from 'expo-router';

import { fromSessionBookingParams, type SessionBookingParams } from '@/lib/sessionBooking';
import { ProviderProfileScreen } from '@/screens/customer/ProviderProfileScreen';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "/providers/<uuid>?categoryId=3". The trade is the one the customer searched;
// a profile opened without it shows no trade price in its header. A session
// booking adds intakeSessionId and durationMinutes; picking a new time for a
// job whose time was taken adds retimeJobId.
export default function CustomerProviderProfile() {
  const { id, categoryId, retimeJobId, ...params } = useLocalSearchParams<
    { id: string; categoryId?: string; retimeJobId?: string } & SessionBookingParams
  >();
  const trade =
    categoryId !== undefined && /^[1-9]\d*$/.test(categoryId) ? Number(categoryId) : null;
  return (
    <ProviderProfileScreen
      providerId={UUID.test(id) ? id : null}
      categoryId={trade}
      session={fromSessionBookingParams(params)}
      retimeJobId={retimeJobId !== undefined && UUID.test(retimeJobId) ? retimeJobId : null}
    />
  );
}
