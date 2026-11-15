import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import { LOAD_STATE } from '@/lib/loadState';
import { availabilityStore } from '@/stores/AvailabilityStore';
import { categoriesFormStore } from '@/stores/CategoriesFormStore';
import { ChipsSkeleton } from '@/screens/shared/ChipsSkeleton';
import { categoriesStore } from '@/stores/CategoriesStore';
import { theme } from '@/theme/theme';

// Back to the profile once the server stored the set; it shows them.
async function save(): Promise<void> {
  if (await categoriesFormStore.submit()) {
    router.back();
  }
}

// Why the form can't show yet, or null when it can. Without the profile the
// form would open empty and saving would overwrite the real trades and rates.
function blockingState() {
  if (availabilityStore.profile === null) {
    return <EmptyState message="Couldn't open your trades. Go back and try again." />;
  }
  const state = categoriesStore.loadState;
  if (state === LOAD_STATE.ERROR && categoriesStore.error !== null) {
    return (
      <ErrorState
        message={categoriesStore.error}
        onRetry={() => categoriesStore.load()}
        retrying={categoriesStore.isLoading}
      />
    );
  }
  if (state === LOAD_STATE.LOADING) {
    return <ChipsSkeleton accessibilityLabel="Loading trades" />;
  }
  return state === LOAD_STATE.EMPTY ? (
    <EmptyState message="No trades are available right now." />
  ) : null;
}

// The provider's trades and a callout rate for each, saved whole. No design
// exists; it borrows the booking form's sections, with the chips signup uses.
// Opened once per visit.
export const CategoriesFormScreen = observer(function CategoriesFormScreen() {
  useEffect(() => {
    categoriesStore.load();
    categoriesFormStore.open();
  }, []);

  const store = categoriesFormStore;
  const blocked = blockingState();

  if (blocked !== null) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        <LoadState>{blocked}</LoadState>
      </Screen>
    );
  }

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <FormScrollView>
        <View style={styles.content}>
          <Typography variant="body" color="textMuted.default">
            Customers find you under the trades you pick. Jobs already booked aren&apos;t affected.
          </Typography>

          <Section title="Trades you offer">
            <ChipRow accessibilityLabel="Your trades">
              {categoriesStore.categories.map(({ id, name }) => (
                <Chip
                  key={id}
                  label={name}
                  selected={store.isSelected(id)}
                  selection="multiple"
                  onPress={() => store.toggle(id)}
                />
              ))}
            </ChipRow>
            {store.selectionError ? (
              <Typography variant="bodySmall" color="status.error">
                {store.selectionError}
              </Typography>
            ) : null}
          </Section>

          {store.selectedCategories.length > 0 ? (
            <Section title="Callout rates">
              {store.selectedCategories.map(({ id, name }) => (
                <Card key={id} variant="flat">
                  <TextInput
                    label={name}
                    value={store.rateOf(id)}
                    onChangeText={(text) => store.setRate(id, text)}
                    error={store.rateErrors[id]}
                    helperText="Optional. Shown as your from price"
                    keyboardType="decimal-pad"
                    editable={!store.isSubmitting}
                  />
                </Card>
              ))}
            </Section>
          ) : null}

          {store.error ? <Notice message={store.error} /> : null}
          <Button label="Save" fullWidth loading={store.isSubmitting} onPress={save} />
        </View>
      </FormScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  // FormScrollView has no vertical padding, and a long list would meet the header.
  content: {
    paddingVertical: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
});
