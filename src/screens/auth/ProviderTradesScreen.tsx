import { useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback, useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ErrorState } from '@/components/ui/ErrorState';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { authStore } from '@/stores/AuthStore';
import { categoriesStore } from '@/stores/CategoriesStore';
import { signupFormStore } from '@/stores/SignupFormStore';
import { theme } from '@/theme/theme';

// Provider signup, step 2. No Figma frame; built from tokens. The details
// from step 1 stay in SignupFormStore, so a failed load loses nothing.
export const ProviderTradesScreen = observer(function ProviderTradesScreen() {
  useFocusEffect(
    useCallback(() => {
      authStore.clearError();
    }, []),
  );
  useEffect(() => {
    categoriesStore.load();
  }, []);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Typography variant="heading2" color="text.secondary">
            Choose your trades
          </Typography>
          <Typography variant="bodyM" color="textMuted.default">
            Select every service you offer.
          </Typography>
        </View>

        {categoriesStore.error ? (
          <ErrorState
            message={categoriesStore.error}
            onRetry={() => categoriesStore.load()}
            retrying={categoriesStore.isLoading}
          />
        ) : !categoriesStore.hasLoaded ? (
          <Spinner accessibilityLabel="Loading trades" />
        ) : categoriesStore.isEmpty ? (
          <ErrorState
            message="No trades are available right now."
            onRetry={() => categoriesStore.load()}
            retrying={categoriesStore.isLoading}
          />
        ) : (
          <View style={styles.form}>
            <View style={styles.chips}>
              {categoriesStore.categories.map((category) => (
                <Chip
                  key={category.id}
                  label={category.name}
                  selected={signupFormStore.isCategorySelected(category.id)}
                  onPress={() => signupFormStore.toggleCategory(category.id)}
                />
              ))}
            </View>

            {signupFormStore.categoryError ? (
              <Typography variant="captionS" color="status.error">
                {signupFormStore.categoryError}
              </Typography>
            ) : null}

            {authStore.error ? (
              <Typography variant="captionS" color="status.error">
                {authStore.error}
              </Typography>
            ) : null}

            <Button
              label="Create account"
              onPress={() => signupFormStore.submitTrades()}
              loading={authStore.isLoading}
              fullWidth
            />
          </View>
        )}
      </ScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
    gap: theme.spacing.xl,
  },
  header: {
    gap: theme.spacing.xs,
  },
  form: {
    gap: theme.spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
});
