import type { ReactNode } from 'react';
import { Text, type TextStyle } from 'react-native';

import { resolveColor, resolveFontFamily, theme } from '@/theme/theme';
import type { ColorPath, FontSizeToken } from '@/theme/types';

export interface TypographyProps {
  variant: FontSizeToken;
  color?: ColorPath;
  align?: 'left' | 'center' | 'right';
  numberOfLines?: number;
  // Caps the system font scale; only Avatar's initials, which sit in a fixed circle.
  maxFontSizeMultiplier?: number;
  children: ReactNode;
}

// Variants shown in capitals. The copy stays in sentence case, so screen
// readers read words, not letters.
const UPPERCASE: ReadonlySet<FontSizeToken> = new Set(['overline']);

const LETTER_SPACINGS: Partial<Record<FontSizeToken, number>> = theme.letterSpacings;

const TABULAR: ReadonlySet<FontSizeToken> = new Set(theme.tabularVariants);

export function Typography({
  variant,
  color = 'text.primary',
  align = 'left',
  numberOfLines,
  maxFontSizeMultiplier,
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
    textTransform: UPPERCASE.has(variant) ? 'uppercase' : 'none',
    letterSpacing: LETTER_SPACINGS[variant] ?? 0,
    fontVariant: TABULAR.has(variant) ? ['tabular-nums'] : [],
  };

  return (
    <Text style={style} numberOfLines={numberOfLines} maxFontSizeMultiplier={maxFontSizeMultiplier}>
      {children}
    </Text>
  );
}
