import { StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export type VoiceNoteState = 'idle' | 'loading' | 'playing' | 'paused' | 'unavailable';

// A voice note as its owner shows it; the bubble adds the side.
export interface VoiceNoteView {
  state: VoiceNoteState;
  // How far it has played, 0–1.
  progress: number;
  // "0:42", or "0:12 / 0:42" once started.
  label: string;
  // The button's: "Play voice note, 42 seconds" or "Pause voice note".
  accessibilityLabel: string;
  onToggle: () => void;
}

export interface VoiceNoteProps extends VoiceNoteView {
  // The bubble it sits in: end is the brand-blue bubble, start the gray one.
  side: 'start' | 'end';
}

// A voice note in a chat bubble: play or pause, how far it has played, and its
// length. One the server can't serve says so, with no button.
export function VoiceNote({
  state,
  progress,
  label,
  accessibilityLabel,
  onToggle,
  side,
}: VoiceNoteProps) {
  const isEnd = side === 'end';
  const textColor = isEnd ? 'text.inverse' : 'textMuted.default';
  if (state === 'unavailable') {
    return (
      <View style={styles.row}>
        <Icon name="mic-outline" size="sm" color={textColor} />
        <Typography variant="bodySmall" color={textColor}>
          Voice note unavailable
        </Typography>
      </View>
    );
  }
  const played = Math.min(1, Math.max(0, progress));
  return (
    <View style={styles.row}>
      <IconButton
        icon={state === 'playing' ? 'pause' : 'play'}
        accessibilityLabel={accessibilityLabel}
        onPress={onToggle}
        loading={state === 'loading'}
      />
      <View style={styles.body}>
        <View
          style={[styles.track, isEnd ? styles.trackEnd : styles.trackStart]}
          importantForAccessibility="no-hide-descendants">
          <View
            style={[
              styles.fill,
              isEnd ? styles.fillEnd : styles.fillStart,
              { width: `${played * 100}%` },
            ]}
          />
        </View>
        <Typography variant="bodySmall" color={textColor}>
          {label}
        </Typography>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  body: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  track: {
    height: theme.progressHeight,
    borderRadius: theme.radii.full,
    overflow: 'hidden',
  },
  trackStart: {
    backgroundColor: theme.colors.border.default,
  },
  trackEnd: {
    backgroundColor: theme.colors.primary.deep,
  },
  fill: {
    height: theme.progressHeight,
  },
  fillStart: {
    backgroundColor: theme.colors.primary.default,
  },
  fillEnd: {
    backgroundColor: theme.colors.text.inverse,
  },
});
