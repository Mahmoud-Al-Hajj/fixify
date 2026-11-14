import { useRouter } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { Screen } from '@/components/ui/Screen';
import { Typography } from '@/components/ui/Typography';
import { onboardingStore, type UserRole } from '@/stores/OnboardingStore';
import { theme } from '@/theme/theme';

// Matching Figma node 23:745 ("Boarding-2", file Lh6ZmllxF1t4Sxi8aC1Prm).
// Target values: subtitle 19/500/28 in `textMuted.default`, built as `title` 19/600/24 (the
// 2026-11-11 type scale); buttons use the
// new `outlinePrimary` variant, radius `radii.md`(12), padding `spacing.lg`x`spacing.sm`,
// gap between them `spacing.sm`(8). Logo->subtitle gap in Figma is 12px (no matching
// token) — using `spacing.md`(16) instead, for consistency with LoginScreen's header
// grouping, per explicit decision (not a silent substitution).
export const WelcomeScreen = observer(function WelcomeScreen() {
  const router = useRouter();

  function handleSelectRole(role: UserRole) {
    onboardingStore.selectRole(role);
    router.push('/step-1');
  }

  return (
    <Screen>
      <View style={styles.container}>
        <View style={styles.header}>
          <Logo size="lg" />
          <Typography variant="title" color="textMuted.default" align="center">
            Your Home, Fixed Fast
          </Typography>
        </View>

        <View style={styles.actions}>
          <Button
            label="Looking for a provider"
            variant="outlinePrimary"
            fullWidth
            onPress={() => handleSelectRole('customer')}
          />
          <Button
            label="I am a provider"
            variant="outlinePrimary"
            fullWidth
            onPress={() => handleSelectRole('provider')}
          />
        </View>
      </View>
    </Screen>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  header: {
    alignItems: 'center',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xl,
  },
  actions: {
    gap: theme.spacing.sm,
  },
});
