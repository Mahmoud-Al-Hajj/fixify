import * as Location from 'expo-location';

import type { GeoPoint } from '@/lib/geo';

// The one wrapper around the phone's location (expo-location, foreground
// only). Neither function throws: a position that can't be read is an
// outcome the map picker shows, not an error (docs/decisions.md).

// A recent fix is good enough to open the map on; older or vaguer is not.
const LAST_KNOWN_MAX_AGE_MS = 5 * 60 * 1000;
const LAST_KNOWN_ACCURACY_M = 100;

export type LocateResult =
  | { kind: 'found'; point: GeoPoint }
  | { kind: 'denied' }
  | { kind: 'off' }
  | { kind: 'unavailable' };

function toPoint(position: Location.LocationObject): GeoPoint {
  return { latitude: position.coords.latitude, longitude: position.coords.longitude };
}

// Where the phone was recently, only if location is already allowed: never
// asks, never waits for a fresh fix. Null otherwise.
export async function lastKnownPoint(): Promise<GeoPoint | null> {
  try {
    const { granted } = await Location.getForegroundPermissionsAsync();
    if (!granted) return null;
    const position = await Location.getLastKnownPositionAsync({
      maxAge: LAST_KNOWN_MAX_AGE_MS,
      requiredAccuracy: LAST_KNOWN_ACCURACY_M,
    });
    return position === null ? null : toPoint(position);
  } catch {
    return null;
  }
}

// "Use my location": asks for permission (Android asks only while it may),
// then reads a precise position.
export async function locate(): Promise<LocateResult> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return { kind: 'denied' };
    if (!(await Location.hasServicesEnabledAsync())) return { kind: 'off' };
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    return { kind: 'found', point: toPoint(position) };
  } catch {
    return { kind: 'unavailable' };
  }
}
