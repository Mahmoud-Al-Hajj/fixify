import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { TextInput } from '@/components/ui/TextInput';
import { aboutFormStore, BIO_MAX_LENGTH } from '@/stores/provider-profile/AboutFormStore';

// Back to the account once the server stored it; it shows there.
async function save(): Promise<void> {
  if (await aboutFormStore.submit()) {
    router.back();
  }
}

// The provider's "About" text, which customers read on their profile. No design
// exists; it borrows the details form's look ("Sample Booking Process.png").
// Opened once per visit, so leaving drops unsaved edits.
export const AboutScreen = observer(function AboutScreen() {
  useEffect(() => {
    aboutFormStore.open();
  }, []);

  const store = aboutFormStore;

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <FormScrollView align="top">
        <Card variant="flat">
          <TextInput
            label="About you"
            value={store.bio}
            onChangeText={(value) => store.setBio(value)}
            placeholder="Your experience, what you fix, how you work"
            helperText={`Customers see this on your profile. ${store.lengthLabel}`}
            autoCapitalize="sentences"
            multiline
            maxLength={BIO_MAX_LENGTH}
            error={store.bioError}
            editable={!store.isSubmitting}
          />
        </Card>

        {store.error ? <Notice message={store.error} /> : null}
        <Button label="Save" fullWidth loading={store.isSubmitting} onPress={save} />
      </FormScrollView>
    </Screen>
  );
});
