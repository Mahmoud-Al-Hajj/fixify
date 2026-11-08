import { Stack } from 'expo-router';
import { StyleSheet } from 'react-native';

import { resolveColor, resolveFontFamily, theme } from '@/theme/theme';

// The provider's screens. Pushed screens get the native header, styled like
// the customer side: a back button and a centred title. (tabs) is declared
// first so the group opens on it when the sign-in guard flips.
export default function ProviderLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerTitleAlign: 'center',
        headerShadowVisible: false,
        headerTintColor: resolveColor('text.primary'),
        headerStyle: styles.header,
        headerTitleStyle: styles.title,
      }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="requests/[id]" options={{ headerShown: true, title: 'Job' }} />
      <Stack.Screen name="quote/[id]" options={{ headerShown: true, title: 'Send a quote' }} />
      <Stack.Screen
        name="follow-up/[id]"
        options={{ headerShown: true, title: 'Follow-up visit' }}
      />
      <Stack.Screen name="parts/[id]" options={{ headerShown: true, title: 'Parts list' }} />
      <Stack.Screen name="hours" options={{ headerShown: true, title: 'Working hours' }} />
      <Stack.Screen name="hours-time" options={{ headerShown: true, title: 'Pick a time' }} />
      <Stack.Screen name="trades" options={{ headerShown: true, title: 'Trades and rates' }} />
      <Stack.Screen name="area" options={{ headerShown: true, title: 'Your district' }} />
      <Stack.Screen name="edit-profile" options={{ headerShown: true, title: 'Your details' }} />
      <Stack.Screen name="activity" options={{ headerShown: true, title: 'Notifications' }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: theme.colors.surface.default,
  },
  title: {
    fontFamily: resolveFontFamily('heading6'),
    fontSize: theme.fontSizes.heading6,
  },
});
