import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from './Icon';
import { RIPPLE_ON_LIGHT } from './ripple';
import { resolveColor, theme } from '@/theme/theme';

export interface IconButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  // A spinner in place of the icon, and no presses, while its action runs.
  loading?: boolean;
  disabled?: boolean;
}

// A round white button with one icon, floating over content such as a map
// (M1c, approved 2026-11-15). Its edge is textMuted.faint, as the outline
// Button's, the 3:1 a control's edge needs.
export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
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
      style={[styles.button, disabled && styles.disabled]}>
      {loading ? (
        <ActivityIndicator color={resolveColor('primary.default')} />
      ) : (
        <Icon name={icon} size="lg" color="primary.default" />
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
    borderWidth: theme.borderWidth,
    borderColor: theme.colors.textMuted.faint,
    backgroundColor: theme.colors.surface.default,
    // Keeps the press ripple inside the circle.
    overflow: 'hidden',
  },
  disabled: {
    opacity: theme.opacity.disabled,
  },
});
