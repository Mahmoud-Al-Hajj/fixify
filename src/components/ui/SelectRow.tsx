import { Pressable, StyleSheet } from 'react-native';

import { Icon } from './Icon';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface SelectRowProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

// One option in a single-choice list, so it reads as a radio button.
export function SelectRow({ label, selected, onPress }: SelectRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Typography variant="bodyL" color={selected ? 'primary.default' : 'text.primary'}>
        {label}
      </Typography>
      {selected ? <Icon name="checkmark" color="primary.default" /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: theme.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderBottomWidth: theme.borderWidth,
    borderBottomColor: theme.colors.border.default,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
});
