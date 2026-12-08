import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { when } from 'mobx';
import { observer } from 'mobx-react-lite';
import { LogBox, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { STACK_ANIMATION } from '@/lib/motion';
import { authStore } from '@/stores/auth/AuthStore';
import { fontStore } from '@/stores/app/FontStore';
import { onboardingStore } from '@/stores/auth/OnboardingStore';
import { resolveColor, theme } from '@/theme/theme';

// The splash calls can reject (no splash registered, already hidden); the app
// starts either way (docs/decisions.md, "Deliberate catches").
SplashScreen.preventAutoHideAsync().catch((e) => {
  if (__DEV__) console.warn('splash', e);
});
void fontStore.load();

// expo-router 57's own pre-mount update on a start from a link (expo/expo#50282);
// remove on SDK 58 (docs/decisions.md, "Hidden dev warnings").
LogBox.ignoreLogs(["Can't perform a React state update on a component that hasn't mounted yet"]);

// Hold the native splash until the fonts have settled, onboarding state has
// loaded from storage and the stored session has been checked with the
// server, so the app never flashes the wrong screen or font before routing.
when(
  () => fontStore.isSettled && onboardingStore.isHydrated && !authStore.isRestoring,
  () => {
    SplashScreen.hideAsync().catch((e) => {
      if (__DEV__) console.warn('splash', e);
    });
  },
);

// Each group is reachable only while its guard holds. When a guard flips
// (onboarding done, signed in, signed out), the router leaves the screen
// that just became unreachable on its own — no screen navigates after auth.
export default observer(function RootLayout() {
  // Text drawn before Inter loads would keep the fallback font.
  if (!fontStore.isSettled) return null;

  // The auth forms pushed from Login get a back arrow and no title, as in
  // "Signup + Onboarding.png"; each form carries its own heading.
  const authFormOptions = {
    headerShown: true,
    animation: STACK_ANIMATION,
    title: '',
    headerShadowVisible: false,
    headerTintColor: resolveColor('text.primary'),
    headerStyle: styles.header,
  };

  // One gesture root for the app (react-native-gesture-handler requires it
  // around any GestureDetector outside a Modal: PhotoCompare).
  return (
    <GestureHandlerRootView style={styles.root}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={authStore.restoreError !== null}>
          <Stack.Screen name="session-error" />
        </Stack.Protected>
        <Stack.Protected guard={!onboardingStore.hasCompletedOnboarding}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>
        <Stack.Protected guard={onboardingStore.hasCompletedOnboarding && authStore.isSignedOut}>
          <Stack.Screen name="login" />
          <Stack.Screen name="login-email" options={authFormOptions} />
          <Stack.Screen name="signup" options={authFormOptions} />
          <Stack.Screen name="signup-trades" options={authFormOptions} />
        </Stack.Protected>
        <Stack.Protected guard={authStore.isCustomer}>
          <Stack.Screen name="(customer)" />
        </Stack.Protected>
        <Stack.Protected guard={authStore.isProvider}>
          <Stack.Screen name="(provider)" />
        </Stack.Protected>
      </Stack>
    </GestureHandlerRootView>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    backgroundColor: theme.colors.surface.default,
  },
});
