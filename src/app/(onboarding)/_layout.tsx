import { Stack } from 'expo-router';

import { STACK_ANIMATION } from '@/lib/motion';

// Without this the group opens on its alphabetically first route (step-1)
// when the root guard sends a new user here.
export const unstable_settings = {
  initialRouteName: 'welcome',
};

export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: STACK_ANIMATION }} />;
}
