import { Tabs } from 'expo-router';
import { StyleSheet, useWindowDimensions, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/ui/Icon';
import { resolveColor, theme } from '@/theme/theme';

function tabIcon(name: IconName) {
  return function TabIcon({ focused }: { focused: boolean }) {
    return <Icon name={name} size="lg" color={focused ? 'primary.default' : 'textMuted.subtle'} />;
  };
}

// The customer's tabs. Jobs joins in C1-7, with its list.
export default function CustomerTabsLayout() {
  const { fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: resolveColor('primary.default'),
        tabBarInactiveTintColor: resolveColor('textMuted.subtle'),
        // The navigator's height is fixed; scaling it keeps the labels whole
        // at large system font sizes.
        tabBarStyle: { height: theme.tabBarHeight * fontScale + insets.bottom },
        tabBarLabelStyle: styles.label,
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home-outline') }} />
      <Tabs.Screen
        name="account"
        options={{ title: 'Account', tabBarIcon: tabIcon('person-outline') }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: theme.fontSizes.caption,
    fontWeight: `${theme.fontWeights.caption}` as TextStyle['fontWeight'],
  },
});
