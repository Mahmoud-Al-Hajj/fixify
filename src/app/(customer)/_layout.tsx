import { Stack } from 'expo-router';
import { StyleSheet } from 'react-native';

import { resolveColor, resolveFontFamily, theme } from '@/theme/theme';

// Screens pushed over the tabs get the native header: a back button and a
// centred title. (tabs) is declared first because declared screens come first
// and the first one is where the group opens when the sign-in guard flips;
// unstable_settings.initialRouteName only orders the undeclared ones.
export default function CustomerLayout() {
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
      <Stack.Screen
        name="district"
        options={{ headerShown: true, title: 'Choose your district' }}
      />
      <Stack.Screen name="edit-details" options={{ headerShown: true, title: 'Your details' }} />
      <Stack.Screen name="providers/index" options={{ headerShown: true }} />
      <Stack.Screen name="providers/[id]" options={{ headerShown: true, title: 'Profile' }} />
      <Stack.Screen name="book" options={{ headerShown: true, title: 'Book' }} />
      <Stack.Screen name="intake" options={{ headerShown: true, title: 'Describe the problem' }} />
      <Stack.Screen name="jobs/[id]" options={{ headerShown: true, title: 'Job' }} />
      <Stack.Screen name="review/[id]" options={{ headerShown: true, title: 'Leave a review' }} />
      <Stack.Screen name="notifications" options={{ headerShown: true, title: 'Notifications' }} />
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
