import Ionicons from '@expo/vector-icons/Ionicons';

import { resolveColor, theme, type ColorPath, type IconSizeToken } from '@/theme/theme';

// The only Ionicons glyphs the app uses; add a name here when a screen needs it.
export type IconName =
  | 'home-outline'
  | 'person-outline'
  | 'clipboard-outline'
  | 'calendar-outline'
  | 'checkmark'
  | 'location-outline'
  // The map picker's centre pin and its "Use my location".
  | 'location'
  | 'locate'
  // The provider's Directions to a pinned job.
  | 'navigate-outline'
  | 'star'
  | 'star-half'
  | 'star-outline'
  | 'time-outline'
  | 'call-outline'
  | 'mail-outline'
  | 'log-out-outline'
  | 'images-outline'
  | 'camera-outline'
  | 'mic-outline'
  | 'stop'
  | 'play'
  | 'pause'
  | 'send'
  | 'close'
  // TextInput's show/hide password toggle.
  | 'eye-outline'
  | 'eye-off-outline'
  | 'chevron-forward'
  | 'ellipse'
  | 'search-outline'
  | 'notifications-outline'
  | 'create-outline'
  | 'alert-circle-outline'
  // A booked visit running late (MetaRow warning).
  | 'hourglass-outline'
  // The AI's mark on its messages (filled, so it isn't Cleaning's outline).
  | 'sparkles'
  // One per job event type (lib/jobEvents.ts eventMark).
  | 'document-text-outline'
  | 'pricetag-outline'
  | 'checkmark-circle-outline'
  | 'close-circle-outline'
  | 'play-circle-outline'
  | 'checkmark-done-outline'
  | 'cash-outline'
  | 'ban-outline'
  | 'list-outline'
  // A return visit's link to the job it is for (JobScreen).
  | 'return-up-back-outline'
  // What the AI noticed, on a diagnosis (DiagnosisSection), and that it was
  // seen in a photo (ObservationRow).
  | 'eye-outline'
  | 'image-outline'
  // The handle of the before and after divider (PhotoCompare).
  | 'swap-horizontal'
  // One per trade (lib/tradeIcons.ts), construct-outline for any other.
  | 'flash-outline'
  | 'water-outline'
  | 'snow-outline'
  | 'hammer-outline'
  | 'brush-outline'
  | 'tv-outline'
  | 'sunny-outline'
  | 'browsers-outline'
  | 'grid-outline'
  | 'key-outline'
  | 'wifi-outline'
  | 'sparkles-outline'
  | 'cube-outline'
  | 'bug-outline'
  | 'flame-outline'
  | 'construct-outline';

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
