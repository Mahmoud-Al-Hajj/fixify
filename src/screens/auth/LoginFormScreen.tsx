import { useFocusEffect, useRouter } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { Link } from '@/components/ui/Link';
import { Logo } from '@/components/ui/Logo';
import { Screen } from '@/components/ui/Screen';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import { authStore } from '@/stores/AuthStore';
import { loginFormStore } from '@/stores/LoginFormStore';
import { theme } from '@/theme/theme';

// Layout from the "Continue with Phone or Email" frame (Signup + Onboarding
// export, row 2); that frame's phone/OTP flow is out of scope, so the fields
// and copy are email and password.
export const LoginFormScreen = observer(function LoginFormScreen() {
  useFocusEffect(
    useCallback(() => {
      authStore.clearError();
      loginFormStore.clearPassword();
    }, []),
  );
  const router = useRouter();

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <FormScrollView>
        <View style={styles.header}>
          <Logo size="md" />
          <Typography variant="heading2" color="text.secondary" align="center">
            Log in
          </Typography>
          <Typography variant="bodyM" color="textMuted.default" align="center">
            Enter your email and password
          </Typography>
        </View>

        <View style={styles.form}>
          <TextInput
            label="Email"
            value={loginFormStore.email}
            onChangeText={(value) => loginFormStore.setEmail(value)}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={loginFormStore.emailError}
          />
          <TextInput
            label="Password"
            value={loginFormStore.password}
            onChangeText={(value) => loginFormStore.setPassword(value)}
            placeholder="Your password"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="password"
            error={loginFormStore.passwordError}
          />

          {authStore.error ? (
            <Typography variant="captionS" color="status.error">
              {authStore.error}
            </Typography>
          ) : null}

          <Button
            label="Log in"
            onPress={() => loginFormStore.submit()}
            loading={authStore.isLoading}
            fullWidth
          />

          <View style={styles.signupRow}>
            <Typography variant="bodyM" color="textMuted.default">
              {"Don't have an account?"}
            </Typography>
            <Link label="Sign up" onPress={() => router.push('/signup')} />
          </View>
        </View>
      </FormScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  form: {
    gap: theme.spacing.md,
  },
  signupRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
});
