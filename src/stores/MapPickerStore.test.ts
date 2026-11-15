import { beforeEach, expect, jest, test } from '@jest/globals';

import { BEIRUT, type GeoPoint } from '@/lib/geo';
import { openUrl } from '@/lib/links';
import { lastKnownPoint, locate, type LocateResult } from '@/lib/location';
import { authStore } from '@/stores/AuthStore';

import {
  CITY_ZOOM,
  LOCATE_ERROR,
  MapPickerStore,
  STREET_ZOOM,
  mapPickerStore,
} from './MapPickerStore';

jest.mock('@/lib/links', () => ({ openUrl: jest.fn() }));
jest.mock('@/lib/location', () => ({ lastKnownPoint: jest.fn(), locate: jest.fn() }));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));

const openUrlMock = jest.mocked(openUrl);
const lastKnownMock = jest.mocked(lastKnownPoint);
const locateMock = jest.mocked(locate);
// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls[0][0];

const pin = { latitude: 33.8961, longitude: 35.4783 };
const cyprus = { latitude: 34.9, longitude: 33.4 };

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

let store: MapPickerStore;

// A picker opened without a pin or a known position, on a loaded map.
async function readyStore(): Promise<MapPickerStore> {
  await store.open(null);
  store.loaded();
  return store;
}

beforeEach(() => {
  jest.resetAllMocks();
  lastKnownMock.mockResolvedValue(null);
  store = new MapPickerStore();
});

test('stays closed until opened, so no map mounts', () => {
  expect(store.status).toBe('closed');
  expect(store.canConfirm).toBe(false);
});

test('without a pin or a known position, opens on Beirut at city zoom', async () => {
  await store.open(null);

  expect(store.start).toEqual(BEIRUT);
  expect(store.startZoom).toBe(CITY_ZOOM);
  expect(store.center).toEqual(BEIRUT);
  expect(store.status).toBe('loading');
});

test('with a pin, opens on it at street zoom without looking up the phone', async () => {
  await store.open(pin);

  expect(store.start).toEqual(pin);
  expect(store.startZoom).toBe(STREET_ZOOM);
  expect(store.center).toEqual(pin);
  expect(lastKnownMock).not.toHaveBeenCalled();
});

test('without a pin, opens where the phone recently was, at street zoom', async () => {
  lastKnownMock.mockResolvedValue({ latitude: 33.89610049, longitude: 35.47829951 });

  await store.open(null);

  expect(store.start).toEqual(pin);
  expect(store.startZoom).toBe(STREET_ZOOM);
});

test('a known position outside the bounds opens on Beirut', async () => {
  lastKnownMock.mockResolvedValue(cyprus);

  await store.open(null);

  expect(store.start).toEqual(BEIRUT);
  expect(store.startZoom).toBe(CITY_ZOOM);
});

test('no map mounts while the position is looked up, nor after closing', async () => {
  const pending = deferred<GeoPoint | null>();
  lastKnownMock.mockReturnValue(pending.promise);

  const opening = store.open(null);
  expect(store.status).toBe('closed');

  store.close();
  pending.resolve(pin);
  await opening;

  expect(store.status).toBe('closed');
  expect(store.center).toEqual(BEIRUT);
});

test('each opening mounts a fresh map', async () => {
  await store.open(null);
  const first = store.mapKey;
  await store.open(pin);

  expect(store.mapKey).not.toBe(first);
});

test('can confirm only once loaded and at rest', async () => {
  await store.open(null);
  expect(store.canConfirm).toBe(false);

  store.loaded();
  expect(store.canConfirm).toBe(true);

  store.moveStarted(true);
  expect(store.canConfirm).toBe(false);

  store.moveEnded(pin);
  expect(store.canConfirm).toBe(true);
});

test('the centre is where the map came to rest, to 6 decimals', async () => {
  await store.open(null);
  store.moveStarted(true);
  store.moveEnded({ latitude: 33.89610049, longitude: 35.47829951 });

  expect(store.center).toEqual(pin);
  expect(store.isMoving).toBe(false);
});

test('a failed load offers a retry from where the map was', async () => {
  await store.open(null);
  store.moveEnded(pin);
  store.failed();
  expect(store.status).toBe('failed');
  const key = store.mapKey;

  store.retry();

  expect(store.status).toBe('loading');
  expect(store.start).toEqual(pin);
  expect(store.mapKey).not.toBe(key);
});

test('retry does nothing unless the load failed', async () => {
  await readyStore();
  const key = store.mapKey;

  store.retry();

  expect(store.status).toBe('ready');
  expect(store.mapKey).toBe(key);
});

test('a load or failure after closing is ignored', async () => {
  await store.open(null);
  store.close();
  store.loaded();
  store.failed();

  expect(store.status).toBe('closed');
});

test('a late failure does not undo a loaded map', async () => {
  await readyStore();
  store.failed();

  expect(store.status).toBe('ready');
});

test('the hint shows on a loaded map until the first drag', async () => {
  await store.open(null);
  expect(store.showsHint).toBe(false);

  store.loaded();
  expect(store.showsHint).toBe(true);

  store.moveStarted(true);
  expect(store.showsHint).toBe(false);
});

test('the camera moving by itself keeps the hint', async () => {
  await readyStore();

  store.moveStarted(false);
  store.moveEnded(BEIRUT);

  expect(store.showsHint).toBe(true);
});

test('a retry keeps the hint gone; a new opening brings it back', async () => {
  await store.open(null);
  store.moveStarted(true);
  store.failed();
  store.retry();
  store.loaded();
  expect(store.showsHint).toBe(false);

  await readyStore();
  expect(store.showsHint).toBe(true);
});

test('Use my location moves the map there at street zoom', async () => {
  await readyStore();
  locateMock.mockResolvedValue({
    kind: 'found',
    point: { latitude: 33.89610049, longitude: 35.47829951 },
  });

  await store.locate();

  expect(store.focus).toEqual({ point: pin, zoom: STREET_ZOOM, seq: expect.any(Number) });
  expect(store.isLocating).toBe(false);
  expect(store.locateError).toBeNull();
});

test('each find moves the map again', async () => {
  await readyStore();
  locateMock.mockResolvedValue({ kind: 'found', point: pin });

  await store.locate();
  const first = store.focus?.seq;
  await store.locate();

  expect(store.focus?.seq).not.toBe(first);
});

const failures: [string, LocateResult, string][] = [
  ['denied', { kind: 'denied' }, LOCATE_ERROR.denied],
  ['off', { kind: 'off' }, LOCATE_ERROR.off],
  ['unavailable', { kind: 'unavailable' }, LOCATE_ERROR.unavailable],
  [
    'outside',
    { kind: 'found', point: cyprus },
    "You're outside Lebanon; pin your address by hand.",
  ],
];

test.each(failures)('%s leaves the map and says why', async (_name, result, message) => {
  await readyStore();
  locateMock.mockResolvedValue(result);

  await store.locate();

  expect(store.locateError).toBe(message);
  expect(store.focus).toBeNull();
  expect(store.isLocating).toBe(false);
});

test('the next tap clears the last error', async () => {
  await readyStore();
  locateMock.mockResolvedValueOnce({ kind: 'denied' });
  await store.locate();

  const pending = deferred<LocateResult>();
  locateMock.mockReturnValueOnce(pending.promise);
  const locating = store.locate();
  expect(store.locateError).toBeNull();
  expect(store.isLocating).toBe(true);

  pending.resolve({ kind: 'found', point: pin });
  await locating;
});

test('a second tap while locating does nothing', async () => {
  await readyStore();
  const pending = deferred<LocateResult>();
  locateMock.mockReturnValueOnce(pending.promise);

  const locating = store.locate();
  await store.locate();
  pending.resolve({ kind: 'found', point: pin });
  await locating;

  expect(locateMock).toHaveBeenCalledTimes(1);
});

test('nothing is located before the map has loaded', async () => {
  await store.open(null);

  await store.locate();

  expect(locateMock).not.toHaveBeenCalled();
});

test('a position found after closing never lands', async () => {
  await readyStore();
  const pending = deferred<LocateResult>();
  locateMock.mockReturnValueOnce(pending.promise);

  const locating = store.locate();
  store.close();
  pending.resolve({ kind: 'found', point: pin });
  await locating;

  expect(store.focus).toBeNull();
  expect(store.isLocating).toBe(false);
});

test('opens the attribution page', async () => {
  openUrlMock.mockResolvedValue(undefined);

  await store.openAttribution();

  expect(openUrlMock).toHaveBeenCalledWith('https://www.openstreetmap.org/copyright');
  expect(store.attributionError).toBeNull();
});

test('a page that cannot open is reported, and cleared on the next try', async () => {
  openUrlMock.mockRejectedValueOnce(new Error('No Activity found to handle Intent'));
  await store.openAttribution();
  expect(store.attributionError).toBe("Couldn't open the page.");

  openUrlMock.mockResolvedValueOnce(undefined);
  await store.openAttribution();
  expect(store.attributionError).toBeNull();
});

test('sign-out closes the shared picker and forgets the centre and the location', async () => {
  await mapPickerStore.open(pin);
  mapPickerStore.loaded();
  locateMock.mockResolvedValue({ kind: 'found', point: pin });
  await mapPickerStore.locate();

  signOut();

  expect(mapPickerStore.status).toBe('closed');
  expect(mapPickerStore.center).toEqual(BEIRUT);
  expect(mapPickerStore.focus).toBeNull();
});
