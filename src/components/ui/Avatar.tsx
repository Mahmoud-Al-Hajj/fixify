import { StyleSheet, View } from 'react-native';

import { Typography } from './Typography';
import { theme } from '@/theme/theme';
import type { ColorPath, FontSizeToken } from '@/theme/types';

export type AvatarSize = keyof typeof theme.avatarSizes;

// subtle: gray circle, blue initials (cards and profiles). filled: blue
// circle, white initials (the Account header).
export type AvatarVariant = 'subtle' | 'filled';

export interface AvatarProps {
  name: string;
  size: AvatarSize;
  variant?: AvatarVariant;
}

const TEXT_VARIANT: Record<AvatarSize, FontSizeToken> = {
  sm: 'captionL',
  md: 'heading7Bold',
  xlm: 'heading4',
  lg: 'heading2',
};

const TEXT_COLOR: Record<AvatarVariant, ColorPath> = {
  subtle: 'primary.default',
  filled: 'text.inverse',
};

// "Samuel Grant" → "SG"; a single name gives one letter.
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
}

// A circle with the person's initials. No one has a photo yet (the server
// never sets avatarUrl). Decorative: the name next to it is what gets read.
export function Avatar({ name, size, variant = 'subtle' }: AvatarProps) {
  return (
    <View
      style={[styles.circle, styles[size], styles[variant]]}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <Typography variant={TEXT_VARIANT[size]} color={TEXT_COLOR[variant]} align="center">
        {initials(name)}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.full,
  },
  subtle: {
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
