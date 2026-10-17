import type { theme } from './theme';

export type ColorToken = keyof typeof theme.colors;
export type SpacingToken = keyof typeof theme.spacing;
export type FontSizeToken = keyof typeof theme.fontSizes;
export type IconSizeToken = keyof typeof theme.iconSizes;

export type ColorPath = {
  [G in ColorToken]: `${G}.${Extract<keyof (typeof theme.colors)[G], string>}`;
}[ColorToken];
