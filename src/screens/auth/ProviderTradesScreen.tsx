import { useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { ErrorState } from '@/components/ui/ErrorState';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { ProgressSteps } from '@/components/ui/ProgressSteps';
import { Screen } from '@/components/ui/Screen';
import { Typography } from '@/components/ui/Typography';
import { LOAD_STATE } from '@/lib/loadState';
import { ChipsSkeleton } from '@/screens/shared/pieces/ChipsSkeleton';
import { authStore } from '@/stores/auth/AuthStore';
import { categoriesStore } from '@/stores/app/CategoriesStore';
import { signupFormStore } from '@/stores/auth/SignupFormStore';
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
    void categoriesStore.load();
  }, []);

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <Page>
        <View style={styles.header}>
          <ProgressSteps total={2} current={1} />
          <Typography variant="headline" color="text.secondary">
            Choose your trades
          </Typography>
          <Typography variant="body" color="textMuted.default">
            Select every service you offer.
          </Typography>
        </View>

        {categoriesStore.loadState === LOAD_STATE.ERROR && categoriesStore.error !== null ? (
          <ErrorState
            message={categoriesStore.error}
            onRetry={() => categoriesStore.load()}
            retrying={categoriesStore.isLoading}
          />
        ) : categoriesStore.loadState === LOAD_STATE.LOADING ? (
          <ChipsSkeleton accessibilityLabel="Loading trades" />
        ) : categoriesStore.loadState === LOAD_STATE.EMPTY ? (
          // Signup can't go on without a trade, so an empty list can be tried again too.
          <ErrorState
            message="No trades are available right now."
            onRetry={() => categoriesStore.load()}
            retrying={categoriesStore.isLoading}
          />
        ) : (
          <View style={styles.form}>
            <ChipRow accessibilityLabel="Your trades">
              {categoriesStore.categories.map((category) => (
                <Chip
                  key={category.id}
                  label={category.name}
                  selected={signupFormStore.isCategorySelected(category.id)}
                  selection="multiple"
                  onPress={() => signupFormStore.toggleCategory(category.id)}
                />
              ))}
            </ChipRow>

            {signupFormStore.categoryError ? (
              <Typography variant="bodySmall" color="status.error">
                {signupFormStore.categoryError}
              </Typography>
            ) : null}

            {authStore.error ? <Notice message={authStore.error} /> : null}

            <Button
              label="Create account"
              onPress={() => signupFormStore.submitTrades()}
              loading={authStore.isLoading}
              fullWidth
            />
          </View>
        )}
      </Page>
    </Screen>
  );
});

const styles = StyleSheet.create({
  header: {
    gap: theme.spacing.xs,
  },
  form: {
    gap: theme.spacing.md,
  },
});
