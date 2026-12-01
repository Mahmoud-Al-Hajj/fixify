// What the AI is reading while it diagnoses, from what the customer actually
// sent: "Reading your 2 messages and 3 photos". No invented stages.
export function readingLine(messageCount: number, photoCount: number): string {
  const messages = messageCount === 1 ? 'message' : `${messageCount} messages`;
  const photos =
    photoCount === 0 ? '' : ` and ${photoCount} ${photoCount === 1 ? 'photo' : 'photos'}`;
  return `Reading your ${messages}${photos}`;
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
