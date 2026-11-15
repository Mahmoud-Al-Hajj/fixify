import { StyleSheet, View } from 'react-native';

import { Typography } from './Typography';
import { avatarTone, type AvatarTone } from '@/lib/avatarTone';
import { theme } from '@/theme/theme';
import type { ColorPath, FontSizeToken } from '@/theme/types';

export type AvatarSize = keyof typeof theme.avatarSizes;

// subtle: a light fill with dark initials, its colour picked by the name
// (cards and profiles). filled: blue, white initials (the Account header).
export type AvatarVariant = 'subtle' | 'filled';

export interface AvatarProps {
  name: string;
  size: AvatarSize;
  variant?: AvatarVariant;
}

const TEXT_VARIANT: Record<AvatarSize, FontSizeToken> = {
  sm: 'labelSmall',
  md: 'label',
  xlm: 'title',
  lg: 'headline',
};

// The circle doesn't grow with the font size, so the initials stop growing at
// 1.3x: two letters of the sm size then still fit its 30 circle (UP2).
const INITIALS_MAX_SCALE = 1.3;

// Initials on each tone's fill: 9.4, 5.2 and 5.8 to 1 (WCAG AA).
const TONE_TEXT: Record<AvatarTone, ColorPath> = {
  blue: 'primary.ink',
  green: 'secondary.ink',
  grey: 'textMuted.default',
};

// "Samuel Grant" → "SG"; a single name gives one letter.
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
}

// The person's initials. No one has a photo yet (the server never sets
// avatarUrl). Decorative: the name next to it is what gets read.
export function Avatar({ name, size, variant = 'subtle' }: AvatarProps) {
  const tone = avatarTone(name);
  const fill = variant === 'filled' ? styles.filled : styles[tone];
  const color = variant === 'filled' ? 'text.inverse' : TONE_TEXT[tone];
  return (
    <View
      style={[styles.base, styles[size], fill]}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <Typography
        variant={TEXT_VARIANT[size]}
        color={color}
        align="center"
        maxFontSizeMultiplier={INITIALS_MAX_SCALE}>
        {initials(name)}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.full,
  },
  blue: {
    backgroundColor: theme.colors.primary.tint,
  },
  green: {
    backgroundColor: theme.colors.secondary.tint,
  },
  grey: {
    backgroundColor: theme.colors.surface.subtle,
  },
  filled: {
    backgroundColor: theme.colors.primary.default,
  },
  sm: {
    width: theme.avatarSizes.sm,
    height: theme.avatarSizes.sm,
  },
  md: {
    width: theme.avatarSizes.md,
    height: theme.avatarSizes.md,
  },
  xlm: {
    width: theme.avatarSizes.xlm,
    height: theme.avatarSizes.xlm,
  },
  lg: {
    width: theme.avatarSizes.lg,
    height: theme.avatarSizes.lg,
  },
});
