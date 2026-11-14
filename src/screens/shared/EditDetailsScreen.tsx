import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { TextInput } from '@/components/ui/TextInput';
import { profileFormStore } from '@/stores/ProfileFormStore';
import { theme } from '@/theme/theme';

// Back to the account once the server stored it; it shows them.
async function save(): Promise<void> {
  if (await profileFormStore.submit()) {
    router.back();
  }
}

// The signed-in user's name and phone, for both roles. No design exists; it
// borrows the booking form's look ("Sample Booking Process.png") through the
// trades form. Opened once per visit, so leaving drops unsaved edits.
export const EditDetailsScreen = observer(function EditDetailsScreen() {
  useEffect(() => {
    profileFormStore.open();
  }, []);

  const store = profileFormStore;

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <FormScrollView>
        <View style={styles.content}>
          <Card variant="flat">
            <View style={styles.fields}>
              <TextInput
                label="Full name"
                value={store.fullName}
                onChangeText={(value) => store.setFullName(value)}
                placeholder="Your full name"
                autoCapitalize="words"
                autoComplete="name"
                error={store.fullNameError}
                editable={!store.isSubmitting}
              />
              <TextInput
                label="Phone"
                value={store.phone}
                onChangeText={(value) => store.setPhone(value)}
                placeholder="+961 70 123 456"
                keyboardType="phone-pad"
                autoComplete="tel"
                error={store.phoneError}
                editable={!store.isSubmitting}
              />
            </View>
          </Card>

          {store.error ? <Notice message={store.error} /> : null}
          <Button label="Save" fullWidth loading={store.isSubmitting} onPress={save} />
        </View>
      </FormScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  // FormScrollView has no vertical padding.
  content: {
    paddingVertical: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  fields: {
    gap: theme.spacing.md,
  },
});
