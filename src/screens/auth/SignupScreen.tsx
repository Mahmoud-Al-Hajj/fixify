import { observer } from 'mobx-react-lite';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import { authStore } from '@/stores/AuthStore';
import { signupFormStore } from '@/stores/SignupFormStore';
import { theme } from '@/theme/theme';

export const SignupScreen = observer(function SignupScreen() {
  return (
    <Screen>
      <View style={styles.container}>
        <View style={styles.header}>
          <Typography variant="heading2" color="text.secondary">
            Create your account
          </Typography>
          <Typography variant="bodyM" color="textMuted.default">
            Enter your email and choose a password to get started.
          </Typography>
        </View>

        <View style={styles.form}>
          <TextInput
            label="Full name"
            value={signupFormStore.fullName}
            onChangeText={(value) => signupFormStore.setFullName(value)}
            placeholder="Your full name"
            error={signupFormStore.fullNameError}
          />
          <TextInput
            label="Email"
            value={signupFormStore.email}
            onChangeText={(value) => signupFormStore.setEmail(value)}
            placeholder="you@example.com"
            keyboardType="email-address"
            error={signupFormStore.emailError}
          />
          <TextInput
            label="Phone"
            value={signupFormStore.phone}
            onChangeText={(value) => signupFormStore.setPhone(value)}
            placeholder="+961 70 123 456"
            keyboardType="phone-pad"
            error={signupFormStore.phoneError}
          />
          <TextInput
            label="Password"
            value={signupFormStore.password}
            onChangeText={(value) => signupFormStore.setPassword(value)}
            placeholder="At least 8 characters"
            secureTextEntry
            error={signupFormStore.passwordError}
          />
          <TextInput
            label="Confirm password"
            value={signupFormStore.confirmPassword}
            onChangeText={(value) => signupFormStore.setConfirmPassword(value)}
            placeholder="Re-enter your password"
            secureTextEntry
            error={signupFormStore.confirmPasswordError}
          />

          {authStore.error ? (
            <Typography variant="captionS" color="status.error">
              {authStore.error}
            </Typography>
          ) : null}

          <Button
            label="Create account"
            onPress={() => signupFormStore.submit()}
            loading={authStore.isLoading}
            disabled={authStore.isLoading}
            fullWidth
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
    gap: theme.spacing.xl,
  },
  header: {
    gap: theme.spacing.xs,
  },
  form: {
    gap: theme.spacing.md,
  },
});
