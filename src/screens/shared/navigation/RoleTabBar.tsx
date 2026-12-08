import type { Tabs } from 'expo-router';
import { observer } from 'mobx-react-lite';
import type { ComponentProps } from 'react';

import type { IconName } from '@/components/ui/Icon';
import { PillTabBar } from '@/components/ui/PillTabBar';
import { jobsStore } from '@/stores/jobs/JobsStore';

// The props the navigator hands a custom tab bar, taken from Tabs itself so
// the navigation package isn't imported directly.
type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export interface RoleTab {
  name: string;
  title: string;
  icon: IconName;
  // The tab that lists the jobs: it carries the count of those that wait on
  // the user while another tab is open.
  showsYourTurn?: boolean;
}

function spokenCount(title: string, count: number): string {
  return `${title}, ${count} ${count === 1 ? 'needs' : 'need'} you`;
}

// A role's bottom tabs: the navigator's routes that appear in tabs, in the
// navigator's order, drawn by PillTabBar. Pressing a tab goes through the
// navigator's own tabPress event, so a screen can still intercept it. The
// jobs tab is badged with JobsStore.yourTurnCount, as fresh as the last jobs
// load, and not while it is the tab showing (its own list says it).
export const RoleTabBar = observer(function RoleTabBar({
  tabs,
  state,
  navigation,
}: TabBarProps & { tabs: readonly RoleTab[] }) {
  const items = state.routes.flatMap((route, index) => {
    const tab = tabs.find((candidate) => candidate.name === route.name);
    if (!tab) return [];
    const focused = state.index === index;
    const badge = tab.showsYourTurn && !focused ? jobsStore.yourTurnCount : 0;
    return [
      {
        key: route.key,
        icon: tab.icon,
        label: tab.title,
        accessibilityLabel: badge > 0 ? spokenCount(tab.title, badge) : tab.title,
        focused,
        badge,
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
});
