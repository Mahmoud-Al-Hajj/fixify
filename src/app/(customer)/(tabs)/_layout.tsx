import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';

import type { IconName } from '@/components/ui/Icon';
import { PillTabBar } from '@/components/ui/PillTabBar';

// The props the navigator hands a custom tab bar, taken from Tabs itself so
// the navigation package isn't imported directly.
type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

// The customer's tabs, in order.
const TABS: readonly { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline' },
  { name: 'jobs', title: 'Jobs', icon: 'clipboard-outline' },
  { name: 'account', title: 'Account', icon: 'person-outline' },
];

function CustomerTabBar({ state, navigation }: TabBarProps) {
  const items = state.routes.flatMap((route, index) => {
    const tab = TABS.find((candidate) => candidate.name === route.name);
    if (!tab) return [];
    const focused = state.index === index;
    return [
      {
        key: route.key,
        icon: tab.icon,
        label: tab.title,
        accessibilityLabel: tab.title,
        focused,
        onPress: () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        },
      },
    ];
  });

  return <PillTabBar items={items} />;
}

export default function CustomerTabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <CustomerTabBar {...props} />}>
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />
      ))}
    </Tabs>
  );
}
