import { Redirect } from 'expo-router';
import { observer } from 'mobx-react-lite';

import AppTabs from '@/components/app-tabs';
import { authStore } from '@/stores/AuthStore';
import { onboardingStore } from '@/stores/OnboardingStore';

export default observer(function TabLayout() {
  // The native splash stays visible until hydration finishes (see
  // AnimatedSplashOverlay), so this only renders null for an instant, if ever.
  if (!onboardingStore.isHydrated) {
    return null;
  }
  if (!onboardingStore.hasCompletedOnboarding) {
    return <Redirect href="/welcome" />;
  }
  if (!authStore.isAuthenticated) {
    return <Redirect href="/login" />;
  }
  return <AppTabs />;
});
