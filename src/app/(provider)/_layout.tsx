import { Stack } from 'expo-router';

import { pushedScreenOptions } from '@/screens/shared/navigation/pushedScreenOptions';

// The provider's screens. Pushed screens get the native header, styled like
// the customer side: a back button and a centred title. (tabs) is declared
// first so the group opens on it when the sign-in guard flips.
export default function ProviderLayout() {
  return (
    <Stack screenOptions={pushedScreenOptions()}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="requests/[id]" options={{ headerShown: true, title: 'Job' }} />
      <Stack.Screen name="quote/[id]" options={{ headerShown: true, title: 'Send a quote' }} />
      <Stack.Screen
        name="follow-up/[id]"
        options={{ headerShown: true, title: 'Follow-up visit' }}
      />
      <Stack.Screen name="parts/[id]" options={{ headerShown: true, title: 'Parts list' }} />
      <Stack.Screen name="move-visit/[id]" options={{ headerShown: true, title: 'New time' }} />
      <Stack.Screen name="cancel-job/[id]" options={{ headerShown: true, title: 'Cancel job' }} />
      <Stack.Screen name="decline/[id]" options={{ headerShown: true, title: 'Decline' }} />
      <Stack.Screen name="hours" options={{ headerShown: true, title: 'Working hours' }} />
      <Stack.Screen name="hours-day" options={{ headerShown: true, title: 'Day' }} />
      <Stack.Screen name="hours-time" options={{ headerShown: true, title: 'Pick a time' }} />
      <Stack.Screen name="trades" options={{ headerShown: true, title: 'Trades and rates' }} />
      <Stack.Screen name="area" options={{ headerShown: true, title: 'Your district' }} />
      <Stack.Screen name="edit-profile" options={{ headerShown: true, title: 'Your details' }} />
      <Stack.Screen name="about" options={{ headerShown: true, title: 'About you' }} />
      <Stack.Screen name="activity" options={{ headerShown: true, title: 'Notifications' }} />
    </Stack>
  );
}
