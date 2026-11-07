import { StyleSheet, View } from 'react-native';

import { Typography } from './Typography';
import { theme } from '@/theme/theme';
import type { ColorPath, FontSizeToken } from '@/theme/types';

export type AvatarSize = keyof typeof theme.avatarSizes;

// subtle: gray, blue initials (cards and profiles). filled: blue, white
// initials (the Account header). inverse: white, deep blue initials (on the
// brand card).
export type AvatarVariant = 'subtle' | 'filled' | 'inverse';

// A circle, or a square with rounded corners (the provider's profile card).
export type AvatarShape = 'circle' | 'rounded';

export interface AvatarProps {
  name: string;
  size: AvatarSize;
  variant?: AvatarVariant;
  shape?: AvatarShape;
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
  inverse: 'primary.ink',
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
export function Avatar({ name, size, variant = 'subtle', shape = 'circle' }: AvatarProps) {
  return (
    <View
      style={[styles.base, styles[shape], styles[size], styles[variant]]}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <Typography variant={TEXT_VARIANT[size]} color={TEXT_COLOR[variant]} align="center">
        {initials(name)}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    borderRadius: theme.radii.full,
  },
  rounded: {
    borderRadius: theme.radii.lg,
  },
  inverse: {
    backgroundColor: theme.colors.surface.default,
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
