import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { theme } from '@/theme/theme';
import type { ColorPath } from '@/theme/types';

export type IconBadgeTone = 'primary' | 'secondary';

export interface IconBadgeProps {
  name: IconName;
  tone: IconBadgeTone;
  // A small green dot on its corner: something new (an unread notification).
  dot?: boolean;
}

const ICON_COLOR: Record<IconBadgeTone, ColorPath> = {
  primary: 'primary.default',
  secondary: 'secondary.dark',
};

// An icon in a tinted circle, to give a row or card a recognisable mark (a
// job's trade). Decorative: the text beside it is what gets read. A confirmed
// success is ui/SuccessMark.
export function IconBadge({ name, tone, dot = false }: IconBadgeProps) {
  return (
    <View
      style={[styles.circle, styles[tone]]}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <Icon name={name} size="md" color={ICON_COLOR[tone]} />
      {dot ? (
        <View style={styles.dot}>
          <Icon name="ellipse" size="sm" color="status.success" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Over the circle's corner, ringed in white so it reads on either tint.
  dot: {
    position: 'absolute',
    top: 0,
    right: 0,
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.surface.default,
  },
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
