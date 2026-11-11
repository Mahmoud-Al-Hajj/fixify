import type { PressableAndroidRippleConfig } from 'react-native';

import { resolveColor } from '@/theme/theme';

// The press ripple of every pressed surface, by what it is drawn on. A rounded
// surface sets overflow: 'hidden' to keep it inside its corners. Text and icon
// targets (Link, the bell, stars) dim to opacity.pressed instead.
export const RIPPLE_ON_LIGHT: PressableAndroidRippleConfig = {
  color: resolveColor('surface.subtle'),
};
// On a brand-blue fill.
export const RIPPLE_ON_BRAND: PressableAndroidRippleConfig = {
  color: resolveColor('primary.deep'),
};
// On a see-through surface with brand-blue content.
export const RIPPLE_ON_TINT: PressableAndroidRippleConfig = {
  color: resolveColor('primary.tint'),
};
// On surface.subtle itself, where RIPPLE_ON_LIGHT would not show.
export const RIPPLE_ON_SUBTLE: PressableAndroidRippleConfig = {
  color: resolveColor('border.default'),
};
