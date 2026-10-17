import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { when } from "mobx";

import { onboardingStore } from "@/stores/OnboardingStore";

SplashScreen.preventAutoHideAsync();

// Hold the native splash until onboarding state has loaded from storage, so
// the app never flashes the wrong screen before routing.
when(
  () => onboardingStore.isHydrated,
  () => {
    SplashScreen.hideAsync();
  }
);

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="signup" options={{ headerShown: false }} />
    </Stack>
  );
}
