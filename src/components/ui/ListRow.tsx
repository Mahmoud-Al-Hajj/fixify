import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { Typography } from './Typography';
import { resolveColor, theme } from '@/theme/theme';

export type ListRowTone = 'default' | 'destructive';

// A row that can be pressed must say what pressing it does; a static row may
// name itself (e.g. "Email: …" where only the address shows).
export type ListRowProps = {
  title: string;
  // A second line under the title.
  supporting?: string;
  leadingIcon: IconName;
  // A figure at the end of the row, e.g. "from $25.00". It never shrinks, so a
  // long title wraps instead.
  value?: string;
  // Trailing text naming the row's action, e.g. "Change".
  actionLabel?: string;
  tone?: ListRowTone;
} & (
  | { onPress?: undefined; accessibilityLabel?: string }
  | { onPress: () => void; accessibilityLabel: string }
);

const RIPPLE = { color: resolveColor('surface.subtle') };

// One row of a ListGroup: an icon, a title with an optional second line, and
// an optional action word at the end. At least listRowMinHeight tall; a
// pressable row ripples under the finger.
export function ListRow(props: ListRowProps) {
  const { title, supporting, value, leadingIcon, actionLabel, tone = 'default' } = props;
  const destructive = tone === 'destructive';
  const label = props.accessibilityLabel ?? [title, supporting, value].filter(Boolean).join(', ');

  const content = (
    <>
      <Icon
        name={leadingIcon}
        size="lg"
        color={destructive ? 'status.error' : 'textMuted.subtle'}
      />
      <View style={styles.text}>
        <Typography
          variant={destructive ? 'heading7Bold' : 'bodyL'}
          color={destructive ? 'status.error' : 'text.heading'}>
          {title}
        </Typography>
        {supporting ? (
          <Typography variant="bodyM" color="textMuted.default">
            {supporting}
          </Typography>
        ) : null}
      </View>
      {value ? (
        <View style={styles.value}>
          <Typography variant="bodyL" color="text.heading">
            {value}
          </Typography>
        </View>
      ) : null}
      {actionLabel ? (
        <Typography variant="captionL" color="primary.default">
          {actionLabel}
        </Typography>
      ) : null}
    </>
  );

  if (props.onPress === undefined) {
    return (
      // Read as one item, not one stop per line.
      <View style={styles.row} accessible accessibilityLabel={label}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={props.onPress}
      android_ripple={RIPPLE}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.row}>
      {content}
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
  value: {
    flexShrink: 0,
  },
});
