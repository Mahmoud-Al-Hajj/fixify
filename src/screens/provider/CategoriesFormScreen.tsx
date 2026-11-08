import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import { availabilityStore } from '@/stores/AvailabilityStore';
import { categoriesFormStore } from '@/stores/CategoriesFormStore';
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
  if (!categoriesStore.hasLoaded) {
    return categoriesStore.error ? (
      <ErrorState
        message={categoriesStore.error}
        onRetry={() => categoriesStore.load()}
        retrying={categoriesStore.isLoading}
      />
    ) : (
      <Spinner accessibilityLabel="Loading trades" />
    );
  }
  return categoriesStore.isEmpty ? (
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
        <View style={styles.state}>{blocked}</View>
      </Screen>
    );
  }

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <FormScrollView>
        <View style={styles.content}>
          <Typography variant="bodyM" color="textMuted.default">
            Customers find you under the trades you pick. Jobs already booked aren&apos;t affected.
          </Typography>

          <View style={styles.section}>
            <Typography variant="heading7Bold" color="text.heading">
              Trades you offer
            </Typography>
            <View style={styles.chips}>
              {categoriesStore.categories.map(({ id, name }) => (
                <Chip
                  key={id}
                  label={name}
                  selected={store.isSelected(id)}
                  selection="multiple"
                  onPress={() => store.toggle(id)}
                />
              ))}
            </View>
            {store.selectionError ? (
              <Typography variant="caption" color="status.error">
                {store.selectionError}
              </Typography>
            ) : null}
          </View>

          {store.selectedCategories.length > 0 ? (
            <View style={styles.section}>
              <Typography variant="heading7Bold" color="text.heading">
                Callout rates
              </Typography>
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
            </View>
          ) : null}

          {store.error ? <Notice message={store.error} /> : null}
          <Button label="Save" fullWidth loading={store.isSubmitting} onPress={save} />
        </View>
      </FormScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  // FormScrollView has no vertical padding, and a long list would meet the header.
  content: {
    paddingVertical: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  section: {
    gap: theme.spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
});
