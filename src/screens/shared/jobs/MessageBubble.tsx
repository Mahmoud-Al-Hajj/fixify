import { observer } from 'mobx-react-lite';

import type { IntakeMessage } from '@/api/intake';
import { ChatBubble, type ChatBubbleAuthor } from '@/components/ui/ChatBubble';
import type { VoiceNoteView } from '@/components/ui/VoiceNote';
import { formatDayAtTime, formatTime } from '@/lib/dateTime';

interface MessageBubbleProps {
  message: IntakeMessage;
  side: 'start' | 'end';
  author?: ChatBubbleAuthor;
  // On a job, read days later, the time carries its day; the live chat
  // shows the time alone.
  withDay?: boolean;
  photoSource: (url: string) => { uri: string; headers: Record<string, string> };
  voiceNoteFor: (message: IntakeMessage) => VoiceNoteView | null;
}

// An intake message as a bubble, on the intake chat and both job screens.
// An observer of its own, so a playing voice note redraws only its bubble,
// and inside a FlatList, whose rows don't follow the store.
export const MessageBubble = observer(function MessageBubble({
  message,
  side,
  author,
  withDay = false,
  photoSource,
  voiceNoteFor,
}: MessageBubbleProps) {
  return (
    <ChatBubble
      side={side}
      author={author}
      text={message.body}
      photos={message.photos.map((photo) => ({
        key: String(photo.id),
        source: photoSource(photo.url),
      }))}
      voiceNote={voiceNoteFor(message)}
      time={withDay ? formatDayAtTime(message.createdAt) : formatTime(message.createdAt)}
    />
  );
});
