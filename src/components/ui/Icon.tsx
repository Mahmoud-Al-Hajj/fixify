import Ionicons from '@expo/vector-icons/Ionicons';

import { resolveColor, theme, type ColorPath, type IconSizeToken } from '@/theme/theme';

// The only Ionicons glyphs the app uses; add a name here when a screen needs it.
export type IconName =
  | 'home-outline'
  | 'person-outline'
  | 'checkmark'
  | 'location-outline'
  | 'star'
  | 'time-outline'
  | 'call-outline'
  | 'images-outline'
  | 'camera-outline'
  | 'send'
  | 'close';

export interface IconProps {
  name: IconName;
  size?: IconSizeToken;
  color?: ColorPath;
}

// Decorative: the touchable around an icon carries its label, so the glyph is
// hidden from screen readers.
export function Icon({ name, size = 'md', color = 'text.primary' }: IconProps) {
  return (
    <Ionicons
      name={name}
      size={theme.iconSizes[size]}
      color={resolveColor(color)}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
