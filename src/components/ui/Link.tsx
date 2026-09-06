import { Pressable, StyleSheet } from 'react-native';

import { Typography } from './Typography';
import type { ColorPath } from '@/theme/types';

export type LinkVariant = 'default' | 'muted' | 'destructive';

export interface LinkProps {
  label: string;
  onPress: () => void;
  variant?: LinkVariant;
  disabled?: boolean;
}

const TEXT_COLOR: Record<LinkVariant, ColorPath> = {
  default: 'primary.default',
  muted: 'textMuted.subtle',
  destructive: 'status.error',
};

export function Link({ label, onPress, variant = 'default', disabled = false }: LinkProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [disabled && styles.disabled, pressed && !disabled && styles.pressed]}>
      <Typography variant="bodyM" color={TEXT_COLOR[variant]}>
        {label}
      </Typography>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.7,
  },
});
