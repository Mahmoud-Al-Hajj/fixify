import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

import type { ColorPath } from '@/theme/types';

export type MetaRowColor = 'muted' | 'urgent' | 'warning';

export interface MetaRowProps {
  icon: IconName;
  text: string;
  // Urgent: red, for a job that can't wait. Warning: orange icon and dark
  // ink, for a visit running late. Muted by default.
  color?: MetaRowColor;
}

const COLORS: Record<MetaRowColor, { icon: ColorPath; text: ColorPath }> = {
  muted: { icon: 'textMuted.subtle', text: 'textMuted.default' },
  urgent: { icon: 'status.error', text: 'status.error' },
  warning: { icon: 'status.warning', text: 'status.warningInk' },
};

// A small icon before a line of secondary text: a date, a time, the next slot.
export function MetaRow({ icon, text, color = 'muted' }: MetaRowProps) {
  const colors = COLORS[color];
  return (
    <View style={styles.row}>
      {/* As tall as the first line, so a wrapped text keeps the icon beside
          its start. */}
      <View style={styles.icon}>
        <Icon name={icon} size="sm" color={colors.icon} />
      </View>
      <View style={styles.text}>
        <Typography variant="bodySmall" color={colors.text}>
          {text}
        </Typography>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
  },
  icon: {
    height: theme.lineHeights.bodySmall,
    justifyContent: 'center',
  },
  text: {
    flexShrink: 1,
  },
});
