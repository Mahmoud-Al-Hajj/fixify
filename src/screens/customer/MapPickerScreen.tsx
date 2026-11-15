import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Footer } from '@/components/ui/Footer';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/components/ui/Link';
import { MapView } from '@/components/ui/MapView';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { MAP_ATTRIBUTION } from '@/lib/geo';
import { bookingFormStore } from '@/stores/BookingFormStore';
import { mapPickerStore } from '@/stores/MapPickerStore';
import { theme } from '@/theme/theme';

// Pinning the booking's address: the customer moves the map under a fixed
// centre pin. No Figma frame; built from the booking screen's tokens.
export const MapPickerScreen = observer(function MapPickerScreen() {
  const store = mapPickerStore;

  // Opens at the booking's pin, else Beirut; closed again when the screen
  // goes, so the next opening never shows a stale map.
  useEffect(() => {
    mapPickerStore.open(bookingFormStore.pin);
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
              onMoveStart={() => store.moveStarted()}
              onMoveEnd={(center) => store.moveEnded(center)}
              onLoad={() => store.loaded()}
              onLoadFail={() => store.failed()}
              accessibilityLabel="Map. Move it to put the pin on your building."
            />
          )}
          {/* Over the map, never catching its touches. */}
          <View style={styles.overlay} pointerEvents="none">
            {store.status === 'ready' ? (
              // Padded by its own height, so the pin's tip is the centre.
              <View style={styles.pin}>
                <Icon name="location" size="xl" color="primary.default" />
              </View>
            ) : (
              <Spinner accessibilityLabel="Loading the map" />
            )}
          </View>
        </View>
      )}
      <Footer>
        <View style={styles.attribution}>
          <Link
            label={MAP_ATTRIBUTION}
            variant="muted"
            onPress={() => store.openAttribution()}
            accessibilityLabel="Map data: OpenFreeMap, OpenMapTiles and OpenStreetMap. Opens the copyright page."
          />
        </View>
        {store.attributionError ? <Notice message={store.attributionError} /> : null}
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
  pin: {
    paddingBottom: theme.iconSizes.xl,
  },
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  attribution: {
    alignItems: 'center',
  },
});
