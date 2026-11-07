import { Pressable, StyleSheet, View } from 'react-native';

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
    minWidth: 44, // minimum touch target — a platform constant, not a design token
    minHeight: 44,
  },
  dot: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  pressed: {
    opacity: 0.8,
  },
});
