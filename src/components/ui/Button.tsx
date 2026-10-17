import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { Typography } from './Typography';
import { resolveColor, theme } from '@/theme/theme';
import type { ColorPath } from '@/theme/types';

export type ButtonVariant =
  'primary' | 'secondary' | 'outline' | 'outlinePrimary' | 'inverse' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  // For when the visible label alone doesn't say what the button does.
  accessibilityLabel?: string;
}

const TEXT_COLOR: Record<ButtonVariant, ColorPath> = {
  primary: 'text.inverse',
  secondary: 'text.primary',
  outline: 'textMuted.subtle',
  outlinePrimary: 'primary.default',
  inverse: 'text.inverse',
  ghost: 'primary.default',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  leftIcon,
  disabled = false,
  loading = false,
  fullWidth = false,
  accessibilityLabel,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
      ]}>
      {loading ? (
        <ActivityIndicator color={resolveColor(TEXT_COLOR[variant])} />
      ) : (
        <>
          {leftIcon}
          <Typography variant="buttonLMedium" color={TEXT_COLOR[variant]} align="center">
            {label}
          </Typography>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    borderRadius: theme.radii.md,
    alignSelf: 'flex-start',
    minHeight: 44, // iOS/Android minimum touch target — a platform constant, not a design token
  },
  primary: {
    backgroundColor: theme.colors.primary.default,
  },
  secondary: {
    backgroundColor: theme.colors.surface.subtle,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
  },
  outline: {
    backgroundColor: theme.colors.surface.default,
    borderWidth: 1,
    borderColor: theme.colors.surface.subtle,
  },
  outlinePrimary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: theme.colors.primary.default,
  },
  inverse: {
    backgroundColor: theme.colors.surface.inverse,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  sm: {
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
  md: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
  },
  lg: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xl,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
});
