import { StyleSheet, View } from 'react-native';

import { Typography } from './Typography';
import { theme } from '@/theme/theme';
import type { FontSizeToken } from '@/theme/types';

export type AvatarSize = keyof typeof theme.avatarSizes;

export interface AvatarProps {
  name: string;
  size: AvatarSize;
}

const TEXT_VARIANT: Record<AvatarSize, FontSizeToken> = {
  sm: 'captionL',
  md: 'heading7Bold',
  lg: 'heading2',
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
export function Avatar({ name, size }: AvatarProps) {
  return (
    <View
      style={[styles.circle, styles[size]]}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <Typography variant={TEXT_VARIANT[size]} color="primary.default" align="center">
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
    backgroundColor: theme.colors.surface.subtle,
  },
  sm: {
    width: theme.avatarSizes.sm,
    height: theme.avatarSizes.sm,
  },
  md: {
    width: theme.avatarSizes.md,
    height: theme.avatarSizes.md,
  },
  lg: {
    width: theme.avatarSizes.lg,
    height: theme.avatarSizes.lg,
  },
});
