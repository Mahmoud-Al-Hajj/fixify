import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface MetaRowProps {
  icon: IconName;
  text: string;
}

// A small icon before a line of secondary text: a date, a time, the next slot.
export function MetaRow({ icon, text }: MetaRowProps) {
  return (
    <View style={styles.row}>
      <Icon name={icon} size="sm" color="textMuted.subtle" />
      <Typography variant="caption" color="textMuted.default">
        {text}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
});
