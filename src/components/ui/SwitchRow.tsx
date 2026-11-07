import { Pressable, Switch, StyleSheet, View } from 'react-native';

import { Typography } from './Typography';
import { resolveColor, theme } from '@/theme/theme';

export interface SwitchRowProps {
  label: string;
  supporting?: string;
  // The saved value: the switch moves only when this does, never on the tap.
  value: boolean;
  // While a change is being saved; taps do nothing.
  disabled?: boolean;
  onValueChange: (next: boolean) => void;
}

const TRACK = {
  false: resolveColor('textMuted.faint'),
  true: resolveColor('secondary.dark'),
};
const THUMB = resolveColor('surface.default');
const RIPPLE = { color: resolveColor('surface.subtle') };

// A setting that is on or off, as one row of a ListGroup: its name, a line
// under it, and a switch at the end. The whole row is one switch for touch and
// for TalkBack.
export function SwitchRow({
  label,
  supporting,
  value,
  disabled = false,
  onValueChange,
}: SwitchRowProps) {
  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      android_ripple={RIPPLE}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={supporting}
      accessibilityState={{ checked: value, disabled }}
      style={styles.row}>
      <View style={styles.text}>
        <Typography variant="bodyLMedium" color="text.heading">
          {label}
        </Typography>
        {supporting ? (
          <Typography variant="bodyS" color="textMuted.default">
            {supporting}
          </Typography>
        ) : null}
      </View>
      {/* The row takes the touch; the switch only shows the value. */}
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
        <Switch value={value} disabled={disabled} trackColor={TRACK} thumbColor={THUMB} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: theme.listRowMinHeight,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  text: {
    flex: 1,
    gap: theme.spacing.xs,
  },
});
