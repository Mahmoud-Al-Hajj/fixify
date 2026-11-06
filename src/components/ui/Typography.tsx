import type { ReactNode } from 'react';
import { Text, type TextStyle } from 'react-native';

import { resolveColor, resolveFontFamily, theme } from '@/theme/theme';
import type { ColorPath, FontSizeToken } from '@/theme/types';

export interface TypographyProps {
  variant: FontSizeToken;
  color?: ColorPath;
  align?: 'left' | 'center' | 'right';
  numberOfLines?: number;
  children: ReactNode;
}

export function Typography({
  variant,
  color = 'text.primary',
  align = 'left',
  numberOfLines,
  children,
}: TypographyProps) {
  // Every value here is per-instance (variant/color/align are props), so a
  // static StyleSheet can't express it — this is the "genuinely dynamic" case.
  // The Inter family carries the weight, so no fontWeight is set.
  const style: TextStyle = {
    fontFamily: resolveFontFamily(variant),
    fontSize: theme.fontSizes[variant],
    lineHeight: theme.lineHeights[variant],
    color: resolveColor(color),
    textAlign: align,
  };

  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}
