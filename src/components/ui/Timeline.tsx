import { StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import { Typography } from './Typography';
import { resolveColor, theme } from '@/theme/theme';

export interface TimelineItem {
  key: string;
  // What happened, already worded.
  text: string;
  // Who and when, already formatted.
  meta: string;
}

export interface TimelineProps {
  // Oldest first; the last is the latest and is marked.
  items: readonly TimelineItem[];
}

// A vertical history: a dot per entry on a line joining them, the latest dot
// in the brand color. Each entry is read as one item.
export function Timeline({ items }: TimelineProps) {
  return (
    <View>
      {items.map((item, index) => {
        const isLatest = index === items.length - 1;
        return (
          <View
            key={item.key}
            style={styles.row}
            accessible
            accessibilityLabel={`${item.text}, ${item.meta}`}>
            <View style={styles.rail}>
              <Icon
                name="ellipse"
                size="sm"
                color={isLatest ? 'primary.default' : 'textMuted.faint'}
              />
              {isLatest ? null : <View style={styles.line} />}
            </View>
            <View style={styles.body}>
              <Typography variant="body" color="text.heading">
                {item.text}
              </Typography>
              <Typography variant="bodySmall" color="textMuted.default">
                {item.meta}
              </Typography>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  rail: {
    alignItems: 'center',
  },
  // A hairline, the platform's thinnest line, joining one dot to the next.
  line: {
    flex: 1,
    width: StyleSheet.hairlineWidth,
    backgroundColor: resolveColor('border.default'),
  },
  body: {
    flex: 1,
    gap: theme.spacing.xs,
    paddingBottom: theme.spacing.md,
  },
});
