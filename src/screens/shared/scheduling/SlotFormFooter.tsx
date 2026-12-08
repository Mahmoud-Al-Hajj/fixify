import { Button } from '@/components/ui/Button';
import { Footer } from '@/components/ui/Footer';
import { Notice } from '@/components/ui/Notice';
import { Typography } from '@/components/ui/Typography';
import { OWN_BOOKING_MESSAGE } from '@/stores/booking/BookingFormStore';

export interface SlotFormFooterProps {
  label: string;
  // The refused submit, shown even when no times are left to pick.
  error: string | null;
  showsButton: boolean;
  canSubmit: boolean;
  showsPickHint: boolean;
  submitting: boolean;
  onSubmit: () => void;
  // The customer's other booking the chosen time falls on: a heads-up and a
  // way to it replace the submit, which the server would refuse.
  clash: SlotClash | null;
}

export interface SlotClash {
  onOpen: () => void;
}

// The footer of a form that picks one free time: the New time picker and the
// provider's follow-up visit. The screen decides whether it shows.
export function SlotFormFooter({
  label,
  error,
  showsButton,
  canSubmit,
  showsPickHint,
  submitting,
  onSubmit,
  clash,
}: SlotFormFooterProps) {
  if (clash !== null) {
    return (
      <Footer>
        {/* A heads-up, not a failure; it also stands for a refusal saying the same. */}
        <Notice message={OWN_BOOKING_MESSAGE} tone="warning" />
        <Button label="Open that booking" fullWidth onPress={clash.onOpen} />
      </Footer>
    );
  }
  return (
    <Footer>
      {error !== null ? <Notice message={error} /> : null}
      {showsButton ? (
        <Button
          label={label}
          fullWidth
          disabled={!canSubmit}
          loading={submitting}
          onPress={onSubmit}
        />
      ) : null}
      {/* Why the button is off until a time is picked. */}
      {showsPickHint ? (
        <Typography variant="bodySmall" color="textMuted.default" align="center">
          Pick a time above.
        </Typography>
      ) : null}
    </Footer>
  );
}
