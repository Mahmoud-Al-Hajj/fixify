import { Tabs } from 'expo-router';

import { TAB_ANIMATION } from '@/lib/motion';
import { RoleTabBar, type RoleTab } from '@/screens/shared/navigation/RoleTabBar';

// The provider's tabs, in order. The routes keep their own paths, so no
// provider path matches a customer one.
const TABS: readonly RoleTab[] = [
  { name: 'dashboard', title: 'Jobs', icon: 'clipboard-outline', showsYourTurn: true },
  { name: 'reviews', title: 'Reviews', icon: 'star-outline' },
  { name: 'profile', title: 'Account', icon: 'person-outline' },
];

export default function ProviderTabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, animation: TAB_ANIMATION }}
      tabBar={(props) => <RoleTabBar tabs={TABS} {...props} />}>
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />
      ))}
    </Tabs>
  );
}
