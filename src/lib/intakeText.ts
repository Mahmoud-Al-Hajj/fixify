// What the AI is reading while it diagnoses, from what the customer actually
// sent: "Reading your 2 messages and 3 photos". No invented stages.
export function readingLine(textCount: number, photoCount: number, voiceCount: number): string {
  // The first part drops its count when there is one: "your message".
  const first = textCount > 0 ? counted(textCount, 'message') : counted(voiceCount, 'voice note');
  const rest = [
    photoCount > 0 ? `${photoCount} ${plural(photoCount, 'photo')}` : null,
    textCount > 0 && voiceCount > 0 ? `${voiceCount} ${plural(voiceCount, 'voice note')}` : null,
  ].filter((part) => part !== null);
  const parts = [first, ...rest];
  const last = parts.pop();
  return `Reading your ${parts.length > 0 ? `${parts.join(', ')} and ${last}` : last}`;
}

function plural(count: number, noun: string): string {
  return count === 1 ? noun : `${noun}s`;
}

function counted(count: number, noun: string): string {
  return count === 1 ? noun : `${count} ${noun}s`;
}

// A voice note's length or position, "0:42" or "1:00", from whole seconds.
export function formatClipLength(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const rest = whole % 60;
  return `${Math.floor(whole / 60)}:${rest < 10 ? '0' : ''}${rest}`;
}

// A voice note's length as read out: "42 seconds", "1 second".
export function spokenClipLength(seconds: number): string {
  const whole = Math.max(1, Math.round(seconds));
  return whole === 1 ? '1 second' : `${whole} seconds`;
}

// Opening lines for an empty conversation (NN/g's use-case suggestions): a
// tap puts one in the composer, never sends it.
export const INTAKE_STARTERS = [
  'Water is leaking under the sink',
  'The power keeps tripping',
  "The AC isn't cooling",
  "The washing machine won't drain",
] as const;
