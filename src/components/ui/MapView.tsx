import { Camera, Map as MapLibreMap, type CameraRef } from '@maplibre/maplibre-react-native';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { LEBANON_BOUNDS, MAP_STYLE_URL, type GeoPoint, type MapFocus } from '@/lib/geo';
import { MAP_FOCUS_DURATION } from '@/lib/motion';

// The country whole at the widest; a building's entrance at the closest.
const MIN_ZOOM = 7;
const MAX_ZOOM = 19;

export interface MapViewProps {
  initialCenter: GeoPoint;
  initialZoom: number;
  focus?: MapFocus | null;
  // false: a still picture of the place (the booking's preview): no pan or
  // zoom, drawn in a TextureView so rounded corners clip it, as a
  // SurfaceView ignores them on Android.
  interactive?: boolean;
  // byUser: a drag or pinch, not the camera setting itself.
  onMoveStart?: (byUser: boolean) => void;
  // Where the map's centre came to rest.
  onMoveEnd?: (center: GeoPoint) => void;
  onLoad?: () => void;
  // The style couldn't load (offline, say). Tiles that fail later raise
  // nothing: they show as the plain background.
  onLoadFail?: () => void;
  // Null hides the map from screen readers, for a preview whose card says
  // what it shows.
  accessibilityLabel: string | null;
}

// The one wrapper around MapLibre (docs/decisions.md): OpenFreeMap's style,
// held to Lebanon, north up and flat. The tiles' attribution is the screen's
// to show as text, so MapLibre's own ornaments are off. Remount it (a new
// key) to load it again.
export function MapView({
  initialCenter,
  initialZoom,
  focus = null,
  interactive = true,
  onMoveStart,
  onMoveEnd,
  onLoad,
  onLoadFail,
  accessibilityLabel,
}: MapViewProps) {
  const camera = useRef<CameraRef>(null);
  // A focus the map mounted with is already behind it, so only a new one
  // moves the camera.
  const appliedSeq = useRef(focus?.seq ?? null);

  useEffect(() => {
    if (focus === null || focus.seq === appliedSeq.current) return;
    appliedSeq.current = focus.seq;
    camera.current?.easeTo({
      center: [focus.point.longitude, focus.point.latitude],
      zoom: focus.zoom,
      duration: MAP_FOCUS_DURATION,
    });
  }, [focus]);

  return (
    <View
      style={styles.container}
      accessible={accessibilityLabel !== null}
      accessibilityLabel={accessibilityLabel ?? undefined}
      importantForAccessibility={accessibilityLabel === null ? 'no-hide-descendants' : 'auto'}
      accessibilityElementsHidden={accessibilityLabel === null}>
      <MapLibreMap
        style={styles.map}
        mapStyle={MAP_STYLE_URL}
        androidView={interactive ? 'surface' : 'texture'}
        attribution={false}
        logo={false}
        compass={false}
        dragPan={interactive}
        touchZoom={interactive}
        doubleTapZoom={interactive}
        doubleTapHoldZoom={interactive}
        touchRotate={false}
        touchPitch={false}
        onRegionWillChange={(event) => onMoveStart?.(event.nativeEvent.userInteraction)}
        onRegionDidChange={(event) => {
          const [longitude, latitude] = event.nativeEvent.center;
          onMoveEnd?.({ latitude, longitude });
        }}
        onDidFinishLoadingMap={() => onLoad?.()}
        onDidFailLoadingMap={() => onLoadFail?.()}>
        <Camera
          ref={camera}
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
