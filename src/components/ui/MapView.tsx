import { Camera, Map as MapLibreMap } from '@maplibre/maplibre-react-native';
import { StyleSheet, View } from 'react-native';

import { LEBANON_BOUNDS, MAP_STYLE_URL, type GeoPoint } from '@/lib/geo';

// The country whole at the widest; a building's entrance at the closest.
const MIN_ZOOM = 7;
const MAX_ZOOM = 19;

export interface MapViewProps {
  initialCenter: GeoPoint;
  initialZoom: number;
  // byUser: a drag or pinch, not the camera setting itself.
  onMoveStart: (byUser: boolean) => void;
  // Where the map's centre came to rest.
  onMoveEnd: (center: GeoPoint) => void;
  onLoad: () => void;
  // The style couldn't load (offline, say). Tiles that fail later raise
  // nothing: they show as the plain background.
  onLoadFail: () => void;
  accessibilityLabel: string;
}

// The one wrapper around MapLibre (docs/decisions.md): OpenFreeMap's style,
// held to Lebanon, north up and flat. The tiles' attribution is the screen's
// to show as text, so MapLibre's own ornaments are off. Remount it (a new
// key) to load it again.
export function MapView({
  initialCenter,
  initialZoom,
  onMoveStart,
  onMoveEnd,
  onLoad,
  onLoadFail,
  accessibilityLabel,
}: MapViewProps) {
  return (
    <View style={styles.container} accessible accessibilityLabel={accessibilityLabel}>
      <MapLibreMap
        style={styles.map}
        mapStyle={MAP_STYLE_URL}
        attribution={false}
        logo={false}
        compass={false}
        touchRotate={false}
        touchPitch={false}
        onRegionWillChange={(event) => onMoveStart(event.nativeEvent.userInteraction)}
        onRegionDidChange={(event) => {
          const [longitude, latitude] = event.nativeEvent.center;
          onMoveEnd({ latitude, longitude });
        }}
        onDidFinishLoadingMap={() => onLoad()}
        onDidFailLoadingMap={() => onLoadFail()}>
        <Camera
          initialViewState={{
            center: [initialCenter.longitude, initialCenter.latitude],
            zoom: initialZoom,
          }}
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          maxBounds={[...LEBANON_BOUNDS]}
        />
      </MapLibreMap>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
});
