import { useFocusEffect, useRouter } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { Link } from '@/components/ui/Link';
import { Notice } from '@/components/ui/Notice';
import { ProgressSteps } from '@/components/ui/ProgressSteps';
import { Screen } from '@/components/ui/Screen';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import { authStore } from '@/stores/auth/AuthStore';
import { signupFormStore } from '@/stores/auth/SignupFormStore';
import { theme } from '@/theme/theme';

export const SignupScreen = observer(function SignupScreen() {
  useFocusEffect(
    useCallback(() => {
      authStore.clearError();
      signupFormStore.clearPasswords();
    }, []),
  );
  const router = useRouter();

  async function handleSubmit() {
    if (await signupFormStore.submitDetails()) {
      router.push('/signup-trades');
    }
  }

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <FormScrollView>
        <View style={styles.header}>
          {/* A provider's signup has a second step, the trades. */}
          {signupFormStore.needsTradesStep ? <ProgressSteps total={2} current={0} /> : null}
          <Typography variant="headline" color="text.secondary">
            Create your account
          </Typography>
          <Typography variant="body" color="textMuted.default">
            Enter your details to get started.
          </Typography>
          <View style={styles.accountTypeRow}>
            <Typography variant="body" color="textMuted.default">
              {signupFormStore.needsTradesStep
                ? 'Signing up as a provider ·'
                : 'Signing up as a customer ·'}
            </Typography>
            <Link
              label="Switch"
              accessibilityLabel={
                signupFormStore.needsTradesStep
                  ? 'Switch to signing up as a customer'
                  : 'Switch to signing up as a provider'
              }
              onPress={() => signupFormStore.switchAccountType()}
            />
          </View>
        </View>

        <View style={styles.form}>
          <TextInput
            label="Full name"
            value={signupFormStore.fullName}
            onChangeText={(value) => signupFormStore.setFullName(value)}
            placeholder="Your full name"
            autoCapitalize="words"
            autoComplete="name"
            error={signupFormStore.fullNameError}
          />
          <TextInput
            label="Email"
            value={signupFormStore.email}
            onChangeText={(value) => signupFormStore.setEmail(value)}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={signupFormStore.emailError}
          />
          <TextInput
            label="Phone"
            value={signupFormStore.phone}
            onChangeText={(value) => signupFormStore.setPhone(value)}
            placeholder="+961 70 123 456"
            keyboardType="phone-pad"
            autoComplete="tel"
            error={signupFormStore.phoneError}
          />
          <TextInput
            label="Password"
            value={signupFormStore.password}
            onChangeText={(value) => signupFormStore.setPassword(value)}
            placeholder="At least 8 characters"
            secureTextEntry
            revealable
            autoCapitalize="none"
            autoComplete="new-password"
            error={signupFormStore.passwordError}
          />
          <TextInput
            label="Confirm password"
            value={signupFormStore.confirmPassword}
            onChangeText={(value) => signupFormStore.setConfirmPassword(value)}
            placeholder="Re-enter your password"
            secureTextEntry
            revealable
            autoCapitalize="none"
            autoComplete="new-password"
            error={signupFormStore.confirmPasswordError}
          />

          {authStore.error ? <Notice message={authStore.error} /> : null}

          <Button
            label={signupFormStore.needsTradesStep ? 'Continue' : 'Create account'}
            onPress={handleSubmit}
            loading={authStore.isLoading}
            fullWidth
          />
        </View>
      </FormScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  header: {
    gap: theme.spacing.xs,
  },
  accountTypeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  form: {
    gap: theme.spacing.md,
  },
});
