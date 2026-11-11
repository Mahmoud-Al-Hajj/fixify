import { Pressable, StyleSheet } from 'react-native';

import { Typography } from './Typography';
import { theme } from '@/theme/theme';
import type { ColorPath } from '@/theme/types';

export type LinkVariant = 'default' | 'muted' | 'destructive';

export interface LinkProps {
  label: string;
  onPress: () => void;
  variant?: LinkVariant;
  disabled?: boolean;
  // For when the visible label alone doesn't say what the link does.
  accessibilityLabel?: string;
}

const TEXT_COLOR: Record<LinkVariant, ColorPath> = {
  default: 'primary.default',
  muted: 'textMuted.subtle',
  destructive: 'status.error',
};

export function Link({
  label,
  onPress,
  variant = 'default',
  disabled = false,
  accessibilityLabel,
}: LinkProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      hitSlop={{
        top: theme.spacing.md,
        bottom: theme.spacing.md,
        left: theme.spacing.sm,
        right: theme.spacing.sm,
      }}
      style={({ pressed }) => [
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}>
      <Typography variant="label" color={TEXT_COLOR[variant]}>
        {label}
      </Typography>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  disabled: {
    opacity: theme.opacity.disabled,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
});
