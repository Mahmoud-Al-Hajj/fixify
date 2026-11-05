import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from './Icon';
import { theme } from '@/theme/theme';

export interface PillTabItem {
  key: string;
  icon: IconName;
  accessibilityLabel: string;
  focused: boolean;
  onPress: () => void;
}

export interface PillTabBarProps {
  items: readonly PillTabItem[];
}

// The bottom tabs as one white pill of round icon buttons, the focused one
// filled (Figma node 32:5579, "Navibar portptaype"). Icons only; each button
// carries its tab's name for screen readers. It sits below the screen's
// content rather than floating over it, and has no background blur.
export function PillTabBar({ items }: PillTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    // The inset is per device, so it can't live in the stylesheet.
    <View style={[styles.container, { paddingBottom: insets.bottom + theme.spacing.sm }]}>
      <View style={styles.pill} accessibilityRole="tablist">
        {items.map((item) => (
          <Pressable
            key={item.key}
            onPress={item.onPress}
            accessibilityRole="tab"
            accessibilityLabel={item.accessibilityLabel}
            accessibilityState={{ selected: item.focused }}
            style={({ pressed }) => [
              styles.item,
              item.focused && styles.focused,
              pressed && styles.pressed,
            ]}>
            <Icon
              name={item.icon}
              size="xl"
              color={item.focused ? 'text.inverse' : 'primary.default'}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    backgroundColor: theme.colors.surface.background,
  },
  pill: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.xs,
    borderRadius: theme.radii.full,
    borderWidth: 1,
    borderColor: theme.colors.surface.subtle,
    backgroundColor: theme.colors.surface.default,
  },
  item: {
    width: theme.tabBarItem,
    height: theme.tabBarItem,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.full,
  },
  focused: {
    backgroundColor: theme.colors.primary.default,
  },
  pressed: {
    opacity: 0.8,
  },
});
