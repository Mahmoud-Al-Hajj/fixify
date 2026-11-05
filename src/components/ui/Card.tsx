import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { theme } from '@/theme/theme';

export type CardVariant = 'default' | 'tile';

// A card that can be pressed must say what pressing it does.
export type CardProps = { children: ReactNode; variant?: CardVariant } & (
  | { onPress?: undefined; accessibilityLabel?: undefined }
  | { onPress: () => void; accessibilityLabel: string }
);

// A bordered surface. A tile has no border, fills the height its row gives it
// and centres its content, so tiles in one row line up.
export function Card(props: CardProps) {
  const { children, variant = 'default' } = props;
  const style = [styles.base, variant === 'tile' && styles.tile];

  if (props.onPress === undefined) {
    return <View style={style}>{children}</View>;
  }
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      style={({ pressed }) => [style, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: theme.colors.surface.default,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
  },
  tile: {
    borderWidth: 0,
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
