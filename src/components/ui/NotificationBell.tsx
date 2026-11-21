import { Pressable, StyleSheet, View } from 'react-native';

import { theme } from '@/theme/theme';

import { Icon } from './Icon';

export interface NotificationBellProps {
  hasUnread: boolean;
  onPress: () => void;
}

// The bell at the top right of a blue header band (Home (1).png, frame 3),
// with a green dot while anything is unread. Used by HeroHeader and
// HeaderBand, never placed by a screen directly.
export function NotificationBell({ hasUnread, onPress }: NotificationBellProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={hasUnread ? 'Notifications, new' : 'Notifications'}
      style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
      <View>
        <Icon name="notifications-outline" size="lg" color="text.inverse" />
        {hasUnread ? (
          // Sits over the bell's top-right corner.
          <View style={styles.dot}>
            <Icon name="ellipse" size="sm" color="status.success" />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bell: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: theme.touchTarget,
    minHeight: theme.touchTarget,
  },
  // Ringed in white, as IconBadge's: the green alone is 2.8:1 on the band,
  // the white ring 7.7:1 (WCAG 1.4.11).
  dot: {
    position: 'absolute',
    top: 0,
    right: 0,
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.surface.default,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
});
