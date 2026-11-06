import { Stack } from 'expo-router';
import { StyleSheet, type TextStyle } from 'react-native';

import { resolveColor, theme } from '@/theme/theme';

// The provider's screens. Pushed screens get the native header, styled like
// the customer side: a back button and a centred title. dashboard is declared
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
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="requests/[id]" options={{ headerShown: true, title: 'Job' }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: theme.colors.surface.default,
  },
  title: {
    fontSize: theme.fontSizes.heading6,
    fontWeight: `${theme.fontWeights.heading6}` as TextStyle['fontWeight'],
  },
});
