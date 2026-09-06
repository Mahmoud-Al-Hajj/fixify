import type { ReactNode } from 'react';
import { Text, type TextStyle } from 'react-native';

import { resolveColor, theme } from '@/theme/theme';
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
  const style: TextStyle = {
    fontSize: theme.fontSizes[variant],
    fontWeight: `${theme.fontWeights[variant]}` as TextStyle['fontWeight'],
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
