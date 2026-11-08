import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';

import type { IconName } from '@/components/ui/Icon';
import { PillTabBar } from '@/components/ui/PillTabBar';

// The props the navigator hands a custom tab bar, taken from Tabs itself so
// the navigation package isn't imported directly.
type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export interface RoleTab {
  name: string;
  title: string;
  icon: IconName;
}

// A role's bottom tabs: the navigator's routes that appear in tabs, in the
// navigator's order, drawn by PillTabBar. Pressing a tab goes through the
// navigator's own tabPress event, so a screen can still intercept it.
export function RoleTabBar({
  tabs,
  state,
  navigation,
}: TabBarProps & { tabs: readonly RoleTab[] }) {
  const items = state.routes.flatMap((route, index) => {
    const tab = tabs.find((candidate) => candidate.name === route.name);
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
