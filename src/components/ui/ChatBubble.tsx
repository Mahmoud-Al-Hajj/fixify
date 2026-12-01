import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { PhotoGrid, type PhotoGridPhoto } from './PhotoGrid';
import { Spinner } from './Spinner';
import { Typography } from './Typography';
import { VoiceNote, type VoiceNoteView } from './VoiceNote';
import { theme } from '@/theme/theme';

// Who wrote a message, named above it: the other side, when it isn't obvious.
export interface ChatBubbleAuthor {
  name: string;
  icon: IconName;
}

export interface ChatBubbleProps {
  // end: the person using the app; start: the other side of the conversation.
  side: 'start' | 'end';
  text: string | null;
  photos: readonly PhotoGridPhoto[];
  // Already formatted for display; none while the message is still coming.
  time?: string;
  author?: ChatBubbleAuthor;
  // The author is still writing it: a small spinner after their name.
  pending?: boolean;
  voiceNote?: VoiceNoteView | null;
}

// One message in a conversation: who wrote it (when named), its photos, its
// voice note, its text, and when it was sent.
export function ChatBubble({
  side,
  text,
  photos,
  time,
  author,
  pending = false,
  voiceNote = null,
}: ChatBubbleProps) {
  const isEnd = side === 'end';
  return (
    <View
      style={[styles.bubble, isEnd ? styles.end : styles.start, voiceNote !== null && styles.wide]}>
      {author !== undefined ? (
        <View style={styles.author}>
          <Icon name={author.icon} size="sm" color="primary.default" />
          <Typography variant="labelSmall" color="primary.ink">
            {author.name}
          </Typography>
          {pending ? (
            <Spinner size="small" accessibilityLabel={`${author.name} is working`} />
          ) : null}
        </View>
      ) : null}
      {photos.length > 0 ? <PhotoGrid photos={photos} variant="inline" /> : null}
      {voiceNote !== null ? <VoiceNote {...voiceNote} side={side} /> : null}
      {text !== null ? (
        <Typography variant="body" color={isEnd ? 'text.inverse' : 'text.primary'}>
          {text}
        </Typography>
      ) : null}
      {time !== undefined ? (
        <Typography
          variant="bodySmall"
          color={isEnd ? 'text.inverse' : 'textMuted.default'}
          align="right">
          {time}
        </Typography>
      ) : null}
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
  // A voice note's bar needs room even with no text beside it.
  wide: {
    width: '80%',
  },
  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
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
