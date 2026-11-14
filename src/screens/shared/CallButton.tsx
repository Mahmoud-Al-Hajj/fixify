import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Notice } from '@/components/ui/Notice';

export interface CallButtonProps {
  // Who is called, for the screen reader.
  name: string;
  onPress: () => void;
  error: string | null;
}

// Call on a job or a provider's profile, with why the dialer didn't open.
// A fragment, so the parent's gap spaces the error.
export function CallButton({ name, onPress, error }: CallButtonProps) {
  return (
    <>
      <Button
        label="Call"
        accessibilityLabel={`Call ${name}`}
        variant="outlinePrimary"
        leftIcon={<Icon name="call-outline" color="primary.default" />}
        fullWidth
        onPress={onPress}
      />
      {error ? <Notice message={error} /> : null}
    </>
  );
}
