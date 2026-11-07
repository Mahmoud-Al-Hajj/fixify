import { StyleSheet, View } from 'react-native';

import { PhotoGrid, type PhotoGridPhoto } from './PhotoGrid';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface ChatBubbleProps {
  // end: the person using the app; start: the other side of the conversation.
  side: 'start' | 'end';
  text: string | null;
  photos: readonly PhotoGridPhoto[];
  // Already formatted for display.
  time: string;
}

// One message in a conversation: its photos, its text, and when it was sent.
export function ChatBubble({ side, text, photos, time }: ChatBubbleProps) {
  const isEnd = side === 'end';
  return (
    <View style={[styles.bubble, isEnd ? styles.end : styles.start]}>
      {photos.length > 0 ? <PhotoGrid photos={photos} variant="inline" /> : null}
      {text !== null ? (
        <Typography variant="bodyM" color={isEnd ? 'text.inverse' : 'text.primary'}>
          {text}
        </Typography>
      ) : null}
      <Typography
        variant="captionS"
        color={isEnd ? 'text.inverse' : 'textMuted.default'}
        align="right">
        {time}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '80%',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.lg,
  },
  end: {
    alignSelf: 'flex-end',
    backgroundColor: theme.colors.primary.default,
  },
  start: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.surface.subtle,
  },
});
