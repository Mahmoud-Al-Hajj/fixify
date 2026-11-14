import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableAndroidRippleConfig,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { RIPPLE_ON_BRAND, RIPPLE_ON_LIGHT, RIPPLE_ON_SUBTLE, RIPPLE_ON_TINT } from './ripple';
import { Typography } from './Typography';
import { PRESS_SCALE, PRESS_SPRING } from '@/lib/motion';
import { resolveColor, theme } from '@/theme/theme';
import type { ColorPath } from '@/theme/types';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type ButtonVariant =
  'primary' | 'secondary' | 'outline' | 'outlinePrimary' | 'destructive' | 'ghost';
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
  ghost: 'primary.default',
};

const RIPPLE: Record<ButtonVariant, PressableAndroidRippleConfig> = {
  primary: RIPPLE_ON_BRAND,
  secondary: RIPPLE_ON_SUBTLE,
  outline: RIPPLE_ON_LIGHT,
  outlinePrimary: RIPPLE_ON_TINT,
  destructive: RIPPLE_ON_LIGHT,
  ghost: RIPPLE_ON_TINT,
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
      android_ripple={RIPPLE[variant]}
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
          {/* Under the body text, as M3's Label Large: a button reads as a
              control, not a heading (approved 2026-11-12). */}
          <Typography variant="label" color={TEXT_COLOR[variant]} align="center">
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
    // Keeps the press ripple inside the rounded corners.
    overflow: 'hidden',
    alignSelf: 'flex-start',
    minHeight: theme.touchTarget,
  },
  primary: {
    backgroundColor: theme.colors.primary.default,
  },
  secondary: {
    backgroundColor: theme.colors.surface.subtle,
    borderWidth: theme.borderWidth,
    borderColor: theme.colors.border.default,
  },
  // textMuted.faint reaches the 3:1 a control's edge needs on white; no
  // border token does (U9, from the 2026-11-07 critique).
  outline: {
    backgroundColor: theme.colors.surface.default,
    borderWidth: theme.borderWidth,
    borderColor: theme.colors.textMuted.faint,
  },
  outlinePrimary: {
    backgroundColor: 'transparent',
    borderWidth: theme.borderWidth,
    borderColor: theme.colors.primary.default,
  },
  // Outlined, not filled: it ends something (a job, a request) and sits
  // under the screen's main action; a confirm follows every press.
  destructive: {
    backgroundColor: theme.colors.surface.default,
    borderWidth: theme.borderWidth,
    borderColor: theme.colors.status.error,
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
    opacity: theme.opacity.disabled,
  },
});
