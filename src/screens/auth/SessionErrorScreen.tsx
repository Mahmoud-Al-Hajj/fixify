import { observer } from 'mobx-react-lite';
import { StyleSheet, View } from 'react-native';

import { ErrorState } from '@/components/ui/ErrorState';
import { Logo } from '@/components/ui/Logo';
import { Screen } from '@/components/ui/Screen';
import { authStore } from '@/stores/auth/AuthStore';
import { theme } from '@/theme/theme';

// While a retry settles the error can be cleared; never an empty message.
const RESTORE_FALLBACK = "We couldn't restore your session. Try again.";

// Shown when a stored session exists but couldn't be checked with the
// server at startup. No Figma frame; built from existing primitives.
export const SessionErrorScreen = observer(function SessionErrorScreen() {
  return (
    <Screen>
      <View style={styles.container}>
        <Logo size="md" />
        <ErrorState
          message={authStore.restoreError ?? RESTORE_FALLBACK}
          onRetry={() => authStore.retryRestore()}
          retrying={authStore.isRestoring}
        />
      </View>
    </Screen>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.md,
  },
});
