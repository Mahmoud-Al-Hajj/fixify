import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Typography } from './Typography';
import { PRESS_SCALE, PRESS_SPRING } from '@/lib/motion';
import { resolveColor, theme } from '@/theme/theme';
import type { ColorPath } from '@/theme/types';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type ButtonVariant =
  'primary' | 'secondary' | 'outline' | 'outlinePrimary' | 'destructive' | 'inverse' | 'ghost';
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
  outline: 'textMuted.default',
  outlinePrimary: 'primary.default',
  destructive: 'status.error',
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
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <AnimatedPressable
      onPress={onPress}
      // A disabled button doesn't fire these, so it never sinks.
      onPressIn={() => {
        scale.set(withSpring(PRESS_SCALE, PRESS_SPRING));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, PRESS_SPRING));
      }}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        styles.base,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        pressStyle,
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
    </AnimatedPressable>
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
  // textMuted.faint reaches the 3:1 a control's edge needs on white; no
  // border token does (U9, from the 2026-11-07 critique).
  outline: {
    backgroundColor: theme.colors.surface.default,
    borderWidth: 1,
    borderColor: theme.colors.textMuted.faint,
  },
  outlinePrimary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: theme.colors.primary.default,
  },
  // Outlined, not filled: it ends something (a job, a request) and sits
  // under the screen's main action; a confirm follows every press.
  destructive: {
    backgroundColor: theme.colors.surface.default,
    borderWidth: 1,
    borderColor: theme.colors.status.error,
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
});
