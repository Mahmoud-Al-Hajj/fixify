import type { IntakeMessage } from '@/api/intake';
import { Section } from '@/components/ui/Section';
import type { VoiceNoteView } from '@/components/ui/VoiceNote';
import { Typography } from '@/components/ui/Typography';
import { MessageBubble } from '@/screens/shared/jobs/MessageBubble';

interface ProblemSectionProps {
  title: string;
  // The server's text copy of the messages ("Voice note (0:42)" for a clip);
  // shown only for a job booked without an intake.
  description: string;
  // The customer's intake messages, without the AI's.
  messages: readonly IntakeMessage[];
  // end: the customer reading their own; start: the provider reading theirs.
  side: 'start' | 'end';
  photoSource: (url: string) => { uri: string; headers: Record<string, string> };
  voiceNoteFor: (message: IntakeMessage) => VoiceNoteView | null;
}

// The problem on a job, on both sides: from an intake, the customer's own
// messages, so a voice note plays; otherwise the description card.
export function ProblemSection({
  title,
  description,
  messages,
  side,
  photoSource,
  voiceNoteFor,
}: ProblemSectionProps) {
  if (messages.length === 0) {
    return (
      <Section title={title} variant="card">
        <Typography variant="body" color="text.heading">
          {description}
        </Typography>
      </Section>
    );
  }
  return (
    <Section title={title}>
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          side={side}
          withDay
          photoSource={photoSource}
          voiceNoteFor={voiceNoteFor}
        />
      ))}
    </Section>
  );
}
