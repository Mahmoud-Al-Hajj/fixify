// Points on the map. A pin is kept to 6 decimals (about 11 cm), the
// precision the server will store (M0's DECIMAL(9,6)), so what the customer
// confirmed is what is sent.

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

// A place to move the map to; a new seq moves it again.
export interface MapFocus {
  point: GeoPoint;
  zoom: number;
  seq: number;
}

// A map opens on the city without a pin; with one, on the street.
export const CITY_ZOOM = 12;
export const STREET_ZOOM = 17;

// Martyrs' Square, downtown Beirut: where the picker opens without a pin.
export const BEIRUT: GeoPoint = { latitude: 33.8938, longitude: 35.5018 };

// Lebanon's extent, padded about 5 km, as [west, south, east, north]: the
// map's centre, and so the pin, stays inside it. A box, not the border: it
// also takes in edges of Syria (Damascus among them) and northern Israel.
export const LEBANON_BOUNDS: readonly [number, number, number, number] = [35.05, 33.0, 36.7, 34.75];

// OpenFreeMap: free tiles, no key (PROGRESS.md "Next pass", 2026-11-14).
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

// The full credit the tiles ask for, on a ui/MapLabel over every map, and the
// page the picker's opens.
export const MAP_ATTRIBUTION = 'OpenFreeMap © OpenMapTiles Data from OpenStreetMap';
export const MAP_ATTRIBUTION_URL = 'https://www.openstreetmap.org/copyright';

const DECIMALS = 1e6;

export function roundPoint(point: GeoPoint): GeoPoint {
  return {
    latitude: Math.round(point.latitude * DECIMALS) / DECIMALS,
    longitude: Math.round(point.longitude * DECIMALS) / DECIMALS,
  };
}

// Google Maps' search link for a point: the Maps app opens it when installed,
// else the browser. No key, no billing (PROGRESS.md "Next pass").
export function directionsUrl(point: GeoPoint): string {
  return `https://www.google.com/maps/search/?api=1&query=${point.latitude},${point.longitude}`;
}

export function isInLebanonBounds(point: GeoPoint): boolean {
  const [west, south, east, north] = LEBANON_BOUNDS;
  return (
    point.longitude >= west &&
    point.longitude <= east &&
    point.latitude >= south &&
    point.latitude <= north
  );
}
