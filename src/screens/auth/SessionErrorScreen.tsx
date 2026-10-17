import { observer } from 'mobx-react-lite';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { Screen } from '@/components/ui/Screen';
import { Typography } from '@/components/ui/Typography';
import { authStore } from '@/stores/AuthStore';
import { theme } from '@/theme/theme';

// Shown when a stored session exists but couldn't be checked with the
// server at startup. No Figma frame; built from existing primitives.
export const SessionErrorScreen = observer(function SessionErrorScreen() {
  return (
    <Screen>
      <View style={styles.container}>
        <View style={styles.header}>
          <Logo size="md" />
          <Typography variant="bodyM" color="textMuted.default" align="center">
            {authStore.restoreError}
          </Typography>
        </View>

        <Button
          label="Try again"
          onPress={() => authStore.retryRestore()}
          loading={authStore.isRestoring}
          fullWidth
        />
      </View>
    </Screen>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.xl,
  },
  header: {
    alignItems: 'center',
    gap: theme.spacing.md,
  },
});
