import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from './Icon';
import { RIPPLE_ON_LIGHT } from './ripple';
import { resolveColor, theme } from '@/theme/theme';

export interface IconButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  // floating: a white circle with an edge, over content such as a map;
  // plain: no fill or edge, an action at the end of a top app bar.
  variant?: 'floating' | 'plain';
  // A spinner in place of the icon, and no presses, while its action runs.
  loading?: boolean;
  disabled?: boolean;
}

// A round button with one icon. Floating, it is white over content such as a
// map (M1c, approved 2026-11-15), its edge textMuted.faint, as the outline
// Button's, the 3:1 a control's edge needs. Plain, it sits in a top app bar
// in the back arrow's color (IN1b, approved 2026-11-21).
export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'floating',
  loading = false,
  disabled = false,
}: IconButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      android_ripple={RIPPLE_ON_LIGHT}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        styles.button,
        variant === 'floating' && styles.floating,
        disabled && styles.disabled,
      ]}>
      {loading ? (
        <ActivityIndicator color={resolveColor('primary.default')} />
      ) : (
        <Icon
          name={icon}
          size="lg"
          color={variant === 'floating' ? 'primary.default' : 'text.heading'}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: theme.touchTarget,
    height: theme.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.full,
    // Keeps the press ripple inside the circle.
    overflow: 'hidden',
  },
  floating: {
    borderWidth: theme.borderWidth,
    borderColor: theme.colors.textMuted.faint,
    backgroundColor: theme.colors.surface.default,
  },
  disabled: {
    opacity: theme.opacity.disabled,
  },
});
