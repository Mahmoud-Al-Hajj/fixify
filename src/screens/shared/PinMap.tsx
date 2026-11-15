import { Pressable, StyleSheet, View } from 'react-native';

import { MapLabel } from '@/components/ui/MapLabel';
import { MapView } from '@/components/ui/MapView';
import { RIPPLE_ON_LIGHT } from '@/components/ui/ripple';
import { MAP_ATTRIBUTION, STREET_ZOOM, type GeoPoint } from '@/lib/geo';
import { MapPin } from '@/screens/shared/MapPin';
import { theme } from '@/theme/theme';

export interface PinMapProps {
  pin: GeoPoint;
  // Tapping the picture does this (the provider's directions); without it,
  // the card around it takes the tap.
  press?: { onPress: () => void; accessibilityLabel: string };
}

// A still map of a pinned place under the picker's pin, mapPreviewHeight
// tall: the booking's preview (M2) and the provider's Where card (M3). The
// map itself takes no touches and is hidden from screen readers; whatever
// is pressed says what it shows. Tiles that fail show the plain background.
export function PinMap({ pin, press }: PinMapProps) {
  if (press === undefined) return <PinMapPicture pin={pin} />;
  return (
    <Pressable
      onPress={press.onPress}
      accessibilityRole="button"
      accessibilityLabel={press.accessibilityLabel}
      android_ripple={RIPPLE}>
      <PinMapPicture pin={pin} />
    </Pressable>
  );
}

// In front of the map, which draws over anything behind it.
const RIPPLE = { ...RIPPLE_ON_LIGHT, foreground: true };

function PinMapPicture({ pin }: { pin: GeoPoint }) {
  return (
    <View style={styles.map} pointerEvents="none">
      {/* Mounted afresh for each new pin: a map takes its centre once. */}
      <MapView
        key={`${pin.latitude},${pin.longitude}`}
        initialCenter={pin}
        initialZoom={STREET_ZOOM}
        interactive={false}
        accessibilityLabel={null}
      />
      <View style={styles.overlay}>
        <MapPin lifted={false} />
      </View>
      <View style={styles.attribution}>
        <MapLabel text={MAP_ATTRIBUTION} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    height: theme.mapPreviewHeight,
    borderRadius: theme.radii.sm,
    overflow: 'hidden',
  },
  // Over the map: the pin's tip on its centre.
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // The bottom left, below the pin, which stands above the centre.
  attribution: {
    position: 'absolute',
    left: theme.spacing.sm,
    right: theme.spacing.sm,
    bottom: theme.spacing.sm,
    alignItems: 'flex-start',
  },
});
