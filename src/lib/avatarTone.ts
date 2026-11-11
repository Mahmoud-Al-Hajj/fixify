// The three looks an initials avatar can take, all from existing tint and
// ink pairs (decided 2026-11-10, docs/ui-research-2-2026-11-10.md §2.4).
export const AVATAR_TONE = {
  blue: 'blue',
  green: 'green',
  grey: 'grey',
} as const;

export type AvatarTone = (typeof AVATAR_TONE)[keyof typeof AVATAR_TONE];

const ORDER: readonly AvatarTone[] = [AVATAR_TONE.blue, AVATAR_TONE.green, AVATAR_TONE.grey];

// The same name always gets the same tone, on every screen and for both
// roles, so a person keeps their colour. Spacing and case don't count.
export function avatarTone(name: string): AvatarTone {
  const key = name.trim().toLowerCase().replace(/\s+/g, ' ');
  if (key === '') return AVATAR_TONE.grey;
  let sum = 0;
  for (const char of key) sum += char.codePointAt(0) ?? 0;
  return ORDER[sum % ORDER.length];
}
