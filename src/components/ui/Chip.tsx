import { Pressable, StyleSheet } from 'react-native';

import { theme } from '@/theme/theme';
import { Icon } from './Icon';
import { RIPPLE_ON_BRAND, RIPPLE_ON_LIGHT } from './ripple';
import { Typography } from './Typography';

export interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  // Whether this chip's set allows several choices or exactly one; 'action'
  // for a suggestion that does something when tapped (M3's suggestion chip),
  // a button that is never checked (pass selected false).
  selection?: 'multiple' | 'single' | 'action';
}

const ROLE = { multiple: 'checkbox', single: 'radio', action: 'button' } as const;

// A toggleable option in a set: it reads as a checkbox when several can be
// chosen, and as a radio button when only one can; or a suggested action.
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
      accessibilityRole={ROLE[selection]}
      accessibilityLabel={label}
      accessibilityState={selection === 'action' ? { disabled } : { checked: selected, disabled }}
      android_ripple={selected ? RIPPLE_ON_BRAND : RIPPLE_ON_LIGHT}
      style={[
        styles.base,
        selected ? styles.selected : styles.unselected,
        disabled && styles.disabled,
      ]}>
      {/* A chosen chip of several shows a check, as M3's filter chip, so
          selected isn't told by colour alone (WCAG 1.4.1; approved 2026-11-14). */}
      {selected && selection === 'multiple' ? (
        <Icon name="checkmark" size="sm" color="text.inverse" />
      ) : null}
      <Typography variant="body" color={selected ? 'text.inverse' : 'text.primary'}>
        {label}
      </Typography>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: theme.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.full,
    borderWidth: theme.borderWidth,
    // Keeps the press ripple inside the rounded corners.
    overflow: 'hidden',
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
    opacity: theme.opacity.disabled,
  },
});
