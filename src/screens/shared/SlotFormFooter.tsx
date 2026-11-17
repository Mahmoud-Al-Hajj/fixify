import { Button } from '@/components/ui/Button';
import { Footer } from '@/components/ui/Footer';
import { Notice } from '@/components/ui/Notice';
import { Typography } from '@/components/ui/Typography';

export interface SlotFormFooterProps {
  label: string;
  // The refused submit, shown even when no times are left to pick.
  error: string | null;
  showsButton: boolean;
  canSubmit: boolean;
  showsPickHint: boolean;
  submitting: boolean;
  onSubmit: () => void;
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
}: SlotFormFooterProps) {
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
