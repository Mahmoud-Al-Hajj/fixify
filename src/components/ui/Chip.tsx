import { Pressable, StyleSheet } from 'react-native';

import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  // Whether this chip's set allows several choices or exactly one.
  selection?: 'multiple' | 'single';
}

// A toggleable option in a set: it reads as a checkbox when several can be
// chosen, and as a radio button when only one can.
export function Chip({
  label,
  selected,
  onPress,
  disabled = false,
  selection = 'multiple',
}: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={selection === 'single' ? 'radio' : 'checkbox'}
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, disabled }}
      style={({ pressed }) => [
        styles.base,
        selected ? styles.selected : styles.unselected,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}>
      <Typography variant="bodyM" color={selected ? 'text.inverse' : 'text.primary'}>
        {label}
      </Typography>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44, // iOS/Android minimum touch target — a platform constant, not a design token
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.full,
    borderWidth: 1,
  },
  selected: {
    backgroundColor: theme.colors.primary.default,
    borderColor: theme.colors.primary.default,
  },
  unselected: {
    backgroundColor: theme.colors.surface.default,
    borderColor: theme.colors.border.default,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
});
