import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { when } from 'mobx';
import { observer } from 'mobx-react-lite';

import { authStore } from '@/stores/AuthStore';
import { onboardingStore } from '@/stores/OnboardingStore';

SplashScreen.preventAutoHideAsync();

// Hold the native splash until onboarding state has loaded from storage and
// the stored session has been checked with the server, so the app never
// flashes the wrong screen before routing.
when(
  () => onboardingStore.isHydrated && !authStore.isRestoring,
  () => {
    SplashScreen.hideAsync();
  },
);

// Each group is reachable only while its guard holds. When a guard flips
// (onboarding done, signed in, signed out), the router leaves the screen
// that just became unreachable on its own — no screen navigates after auth.
export default observer(function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={authStore.restoreError !== null}>
        <Stack.Screen name="session-error" />
      </Stack.Protected>
      <Stack.Protected guard={!onboardingStore.hasCompletedOnboarding}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
      <Stack.Protected guard={onboardingStore.hasCompletedOnboarding && authStore.isSignedOut}>
        <Stack.Screen name="login" />
        <Stack.Screen name="login-email" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="signup-trades" />
      </Stack.Protected>
      <Stack.Protected guard={authStore.isCustomer}>
        <Stack.Screen name="(customer)" />
      </Stack.Protected>
      <Stack.Protected guard={authStore.isProvider}>
        <Stack.Screen name="(provider)" />
      </Stack.Protected>
    </Stack>
  );
});
