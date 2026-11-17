import { StyleSheet, View } from 'react-native';

import { Typography } from './Typography';
import { theme } from '@/theme/theme';

import type { ColorPath } from '@/theme/types';

export type NoticeTone = 'error' | 'warning';

export interface NoticeProps {
  message: string;
  // Warning: the AI's safety note, a caution rather than something that
  // failed. Error by default.
  tone?: NoticeTone;
}

const TEXT: Record<NoticeTone, ColorPath> = {
  error: 'status.error',
  warning: 'status.warningInk',
};

// A message that must not be missed, such as a safety warning. Announced as
// an alert by screen readers.
export function Notice({ message, tone = 'error' }: NoticeProps) {
  return (
    <View style={[styles.notice, styles[tone]]} accessibilityRole="alert">
      <Typography variant="body" color={TEXT[tone]}>
        {message}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    padding: theme.spacing.md,
    borderWidth: theme.borderWidth,
    borderRadius: theme.radii.md,
  },
  error: {
    borderColor: theme.colors.status.error,
  },
  warning: {
    borderColor: theme.colors.status.warning,
  },
});
