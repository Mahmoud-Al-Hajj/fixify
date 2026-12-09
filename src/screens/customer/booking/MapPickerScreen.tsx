import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Footer } from '@/components/ui/Footer';
import { IconButton } from '@/components/ui/IconButton';
import { MapLabel } from '@/components/ui/MapLabel';
import { MapView } from '@/components/ui/MapView';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { MAP_ATTRIBUTION } from '@/lib/geo';
import { HINT_EXIT } from '@/lib/motion';
import { bookingFormStore } from '@/stores/booking/BookingFormStore';
import { MapPin } from '@/screens/shared/map/MapPin';
import { mapPickerStore } from '@/stores/booking/MapPickerStore';
import { theme } from '@/theme/theme';

// Pinning the booking's address: the customer moves the map under a fixed
// centre pin. No Figma frame; built from the booking screen's tokens.
export const MapPickerScreen = observer(function MapPickerScreen() {
  const store = mapPickerStore;

  // Opens at the booking's pin, else where the phone recently was (only if
  // location is already allowed), else Beirut; closed again when the screen
  // goes, so the next opening never shows a stale map.
  useEffect(() => {
    void mapPickerStore.open(bookingFormStore.pin);
    return () => mapPickerStore.close();
  }, []);

  return (
    <Screen edges={['right', 'left']}>
      {store.status === 'failed' ? (
        <View style={styles.state}>
          <ErrorState
            message="Couldn't load the map. Check your connection and try again."
            onRetry={() => store.retry()}
          />
        </View>
      ) : (
        <View style={styles.mapArea}>
          {store.status === 'closed' ? null : (
            <MapView
              key={store.mapKey}
              initialCenter={store.start}
              initialZoom={store.startZoom}
              focus={store.focus}
              onMoveStart={(byUser) => store.moveStarted(byUser)}
              onMoveEnd={(center) => store.moveEnded(center)}
              onLoad={() => store.loaded()}
              onLoadFail={() => store.failed()}
              accessibilityLabel="Map. Move it to put the pin on your building."
            />
          )}
          {/* Over the map, never catching its touches. */}
          <View style={styles.overlay} pointerEvents="none">
            {store.status === 'ready' ? (
              <MapPin lifted={store.isMoving} />
            ) : (
              <Spinner accessibilityLabel="Loading the map" />
            )}
          </View>
          {store.showsHint ? (
            <Animated.View style={styles.hintArea} pointerEvents="none" exiting={HINT_EXIT}>
              <MapLabel text="Drag the map to put the pin on your building" />
            </Animated.View>
          ) : null}
          {store.status === 'ready' ? (
            <>
              <View style={styles.attribution}>
                <MapLabel
                  text={MAP_ATTRIBUTION}
                  onPress={() => store.openAttribution()}
                  accessibilityLabel="Map data: OpenFreeMap, OpenMapTiles, OpenStreetMap. Opens the copyright page"
                />
              </View>
              <View style={styles.locate}>
                <IconButton
                  icon="locate"
                  accessibilityLabel="Use my location"
                  loading={store.isLocating}
                  onPress={() => store.locate()}
                />
              </View>
            </>
          ) : null}
        </View>
      )}
      <Footer>
        {store.attributionError ? <Notice message={store.attributionError} /> : null}
        {store.locateError ? <Notice message={store.locateError} /> : null}
        <Button
          label="Use this location"
          fullWidth
          disabled={!store.canConfirm}
          onPress={() => {
            bookingFormStore.setPin(store.center);
            router.back();
          }}
        />
      </Footer>
    </Screen>
  );
});

const styles = StyleSheet.create({
  mapArea: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Over the top of the map, never catching its touches.
  hintArea: {
    position: 'absolute',
    top: theme.spacing.md,
    left: theme.spacing.lg,
    right: theme.spacing.lg,
    alignItems: 'center',
  },
  // The map's bottom right, in thumb reach above the footer.
  locate: {
    position: 'absolute',
    right: theme.spacing.md,
    bottom: theme.spacing.md,
  },
  // The map's bottom left, wrapping short of the locate button.
  attribution: {
    position: 'absolute',
    left: theme.spacing.md,
    right: theme.spacing.md + theme.touchTarget + theme.spacing.sm,
    bottom: theme.spacing.md,
    alignItems: 'flex-start',
  },
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
});
