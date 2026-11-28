import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';

import { Button } from '@/components/ui/Button';
import { Footer } from '@/components/ui/Footer';
import { Notice } from '@/components/ui/Notice';
import { Typography } from '@/components/ui/Typography';
import type { SessionBooking } from '@/lib/sessionBooking';
import { OWN_BOOKING_MESSAGE } from '@/lib/timeClash';
import { bookingFormStore } from '@/stores/BookingFormStore';
import { jobStore } from '@/stores/JobStore';
import { providerProfileStore } from '@/stores/ProviderProfileStore';

export interface ProfileBookFooterProps {
  // Picking a new time for the open job instead of booking a new one.
  retiming: boolean;
  // That job, while retiming: its own time never clashes with itself.
  ownJobId: string | null;
  // The searched trade, for the booking draft.
  categoryId: number | null;
  // Set when booking from an intake session.
  session: SessionBooking | null;
}

// Back to the job once the server took the new time; the job screen
// refetches on focus and its quote names the new time.
async function retimeTo(start: string): Promise<void> {
  if (await jobStore.changeRequestedStart(start)) {
    router.back();
  }
}

// Fixed below the scroll, like the design's Select button.
export const ProfileBookFooter = observer(function ProfileBookFooter({
  retiming,
  ownJobId,
  categoryId,
  session,
}: ProfileBookFooterProps) {
  const store = providerProfileStore;
  // Why the button is off until a time is picked.
  const pickHint = !store.hasSelection ? (
    <Typography variant="body" color="textMuted.default" align="center">
      Pick a time above.
    </Typography>
  ) : null;
  // Booking or moving to a time the customer already has booked would be
  // refused (CUSTOMER_TIME_CONFLICT): say so before the form, and offer that booking.
  const clash = store.selectedClash(ownJobId);

  return (
    <Footer>
      {clash !== null ? (
        <>
          {/* A heads-up, not a failure: nothing was sent. */}
          <Notice message={OWN_BOOKING_MESSAGE} tone="warning" />
          <Button
            label="Open that booking"
            fullWidth
            onPress={() => router.push({ pathname: '/jobs/[id]', params: { id: clash } })}
          />
        </>
      ) : retiming ? (
        <>
          {jobStore.otherActionError ? <Notice message={jobStore.otherActionError} /> : null}
          <Button
            label="Use this time"
            fullWidth
            disabled={!store.hasSelection}
            loading={jobStore.isRetiming}
            onPress={() => {
              if (store.selectedSlot !== null) void retimeTo(store.selectedSlot.start);
            }}
          />
          {pickHint}
        </>
      ) : (
        <>
          <Button
            label="Request this time"
            fullWidth
            disabled={!store.hasSelection}
            onPress={() => {
              const draft = store.bookingDraft(categoryId, session?.intakeSessionId ?? null);
              if (draft === null) return;
              bookingFormStore.begin(draft, session?.isUrgent ?? false);
              router.push('/book');
            }}
          />
          {pickHint}
        </>
      )}
    </Footer>
  );
});
