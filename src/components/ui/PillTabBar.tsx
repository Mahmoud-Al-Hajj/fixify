import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from './Icon';
import { RIPPLE_ON_LIGHT } from './ripple';
import { Typography } from './Typography';
import { TAB_INDICATOR } from '@/lib/motion';
import { theme } from '@/theme/theme';

export interface PillTabItem {
  key: string;
  icon: IconName;
  label: string;
  accessibilityLabel: string;
  focused: boolean;
  // A count over the icon; nothing is drawn for 0 or undefined. The
  // accessibilityLabel says it, since the badge itself isn't read out.
  badge?: number;
  onPress: () => void;
}

const BADGE_MAX = 99;

export interface PillTabBarProps {
  items: readonly PillTabItem[];
}

const RIPPLE = {
  ...RIPPLE_ON_LIGHT,
  borderless: true,
  radius: theme.tabIndicator.width / 2,
};

// One tab: its icon in a pill that grows in when the tab is chosen and fades
// when it isn't (lib/motion; instant with reduce motion), and its name below.
// The chosen tab is marked by colour and the pill, not by weight. A badge is
// Material's large one: a red count on the icon's top-right corner, "99+"
// past 99.
function TabItem({ item }: { item: PillTabItem }) {
  const { focused, badge = 0 } = item;
  const pillStyle = useAnimatedStyle(() => ({
    opacity: withTiming(focused ? 1 : 0, TAB_INDICATOR),
    transform: [{ scaleX: withTiming(focused ? 1 : 0.5, TAB_INDICATOR) }],
  }));
  const color = focused ? 'primary.default' : 'textMuted.default';

  return (
    <Pressable
      onPress={item.onPress}
      android_ripple={RIPPLE}
      accessibilityRole="tab"
      accessibilityLabel={item.accessibilityLabel}
      accessibilityState={{ selected: focused }}
      style={styles.item}>
      <View style={styles.indicator}>
        {/* Behind the icon, so it overlaps by design. */}
        <Animated.View style={[styles.pill, pillStyle]} />
        <Icon name={item.icon} size="lg" color={color} />
        {badge > 0 ? (
          // Over the icon's corner, so it overlaps by design.
          <View style={styles.badge}>
            <Typography variant="captionS" color="text.inverse" align="center">
              {badge > BADGE_MAX ? `${BADGE_MAX}+` : String(badge)}
            </Typography>
          </View>
        ) : null}
      </View>
      <Typography variant="captionM" color={color} align="center">
        {item.label}
      </Typography>
    </Pressable>
  );
}

// The customer's bottom tabs as Material's navigation bar ("C · Now"): a
// white bar along the bottom edge with a hairline above it, each tab an icon
// over its name. It sits below the screen's content rather than over it.
export function PillTabBar({ items }: PillTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    // The inset is per device, so it can't live in the stylesheet.
    <View style={[styles.bar, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
      {items.map((item) => (
        <TabItem key={item.key} item={item} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border.default,
    backgroundColor: theme.colors.surface.default,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.sm,
  },
  indicator: {
    width: theme.tabIndicator.width,
    height: theme.tabIndicator.height,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    ...StyleSheet.absoluteFill,
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.primary.tint,
  },
  // Starts a little right of the icon's centre and at the indicator's top, so
  // it covers the icon's top-right corner. The minimums let it grow with the
  // count and with large text.
  badge: {
    position: 'absolute',
    top: 0,
    left: theme.tabIndicator.width / 2 + theme.spacing.xs,
    minWidth: theme.badge.count,
    minHeight: theme.badge.count,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.status.error,
  },
});
