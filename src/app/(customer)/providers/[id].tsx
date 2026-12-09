import { useLocalSearchParams } from 'expo-router';

import { positiveIntParam, uuidParam } from '@/lib/routeParams';
import { fromSessionBookingParams, type SessionBookingParams } from '@/lib/sessionBooking';
import { ProviderProfileScreen } from '@/screens/customer/providers/ProviderProfileScreen';

// "/providers/<uuid>?categoryId=3". The trade is the one the customer searched;
// a profile opened without it shows no trade price in its header. A session
// booking adds intakeSessionId and durationMinutes; picking a new time for a
// job whose time was taken adds retimeJobId.
export default function CustomerProviderProfile() {
  const { id, categoryId, retimeJobId, ...params } = useLocalSearchParams<
    { id: string; categoryId?: string; retimeJobId?: string } & SessionBookingParams
  >();
  return (
    <ProviderProfileScreen
      providerId={uuidParam(id)}
      categoryId={positiveIntParam(categoryId)}
      session={fromSessionBookingParams(params)}
      retimeJobId={uuidParam(retimeJobId)}
    />
  );
}
