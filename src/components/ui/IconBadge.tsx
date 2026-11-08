import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon, type IconName } from './Icon';
import { SUCCESS_ENTERING } from '@/lib/motion';
import { theme } from '@/theme/theme';
import type { ColorPath } from '@/theme/types';

export type IconBadgeTone = 'primary' | 'secondary';

export interface IconBadgeProps {
  name: IconName;
  tone: IconBadgeTone;
  // Pops into place when it first appears, for a confirmed success (lib/motion).
  popIn?: boolean;
}

const ICON_COLOR: Record<IconBadgeTone, ColorPath> = {
  primary: 'primary.default',
  secondary: 'secondary.dark',
};

// An icon in a tinted circle, to give a row or card a recognisable mark (a
// job's trade). Decorative: the text beside it is what gets read.
export function IconBadge({ name, tone, popIn = false }: IconBadgeProps) {
  return (
    <Animated.View
      entering={popIn ? SUCCESS_ENTERING : undefined}
      style={[styles.circle, styles[tone]]}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <Icon name={name} size="md" color={ICON_COLOR[tone]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: theme.avatarSizes.md,
    height: theme.avatarSizes.md,
    borderRadius: theme.radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: theme.colors.primary.tint,
  },
  secondary: {
    backgroundColor: theme.colors.secondary.tint,
  },
});
