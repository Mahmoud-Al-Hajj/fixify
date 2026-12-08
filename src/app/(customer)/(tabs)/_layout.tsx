import { Tabs } from 'expo-router';

import { TAB_ANIMATION } from '@/lib/motion';
import { RoleTabBar, type RoleTab } from '@/screens/shared/navigation/RoleTabBar';

// The customer's tabs, in order.
const TABS: readonly RoleTab[] = [
  { name: 'index', title: 'Home', icon: 'home-outline' },
  { name: 'jobs', title: 'Jobs', icon: 'clipboard-outline', showsYourTurn: true },
  { name: 'account', title: 'Account', icon: 'person-outline' },
];

export default function CustomerTabsLayout() {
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
