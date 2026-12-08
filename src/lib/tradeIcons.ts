import type { IconName } from '@/components/ui/Icon';

// The glyph for each trade name the server seeds (fixify-server
// schema.sql INSERT INTO categories). A trade added later gets the generic one rather than
// no icon.
const TRADE_ICONS: Record<string, IconName> = {
  Electrician: 'flash-outline',
  Plumber: 'water-outline',
  'AC & Refrigeration': 'snow-outline',
  Carpenter: 'hammer-outline',
  Painter: 'brush-outline',
  'Appliance Repair': 'tv-outline',
  'Generator & Solar': 'sunny-outline',
  'Aluminium & Glass': 'browsers-outline',
  'Tiling & Masonry': 'grid-outline',
  Locksmith: 'key-outline',
  'Satellite & Internet': 'wifi-outline',
  Cleaning: 'sparkles-outline',
  'Moving & Delivery': 'cube-outline',
  'Pest Control': 'bug-outline',
  'Welding & Metalwork': 'flame-outline',
};

const FALLBACK_ICON: IconName = 'construct-outline';

export function tradeIcon(name: string): IconName {
  return Object.hasOwn(TRADE_ICONS, name) ? TRADE_ICONS[name] : FALLBACK_ICON;
}
