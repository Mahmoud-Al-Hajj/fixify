import { beforeEach, expect, jest, test } from '@jest/globals';

import { BEIRUT } from '@/lib/geo';
import { openUrl } from '@/lib/links';
import { authStore } from '@/stores/AuthStore';

import { CITY_ZOOM, MapPickerStore, STREET_ZOOM, mapPickerStore } from './MapPickerStore';

jest.mock('@/lib/links', () => ({ openUrl: jest.fn() }));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));

const openUrlMock = jest.mocked(openUrl);
// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls[0][0];

const pin = { latitude: 33.8961, longitude: 35.4783 };

let store: MapPickerStore;

beforeEach(() => {
  jest.resetAllMocks();
  store = new MapPickerStore();
});

test('stays closed until opened, so no map mounts', () => {
  expect(store.status).toBe('closed');
  expect(store.canConfirm).toBe(false);
});

test('without a pin, opens on Beirut at city zoom', () => {
  store.open(null);

  expect(store.start).toEqual(BEIRUT);
  expect(store.startZoom).toBe(CITY_ZOOM);
  expect(store.center).toEqual(BEIRUT);
  expect(store.status).toBe('loading');
});

test('with a pin, opens on it at street zoom', () => {
  store.open(pin);

  expect(store.start).toEqual(pin);
  expect(store.startZoom).toBe(STREET_ZOOM);
  expect(store.center).toEqual(pin);
});

test('each opening mounts a fresh map', () => {
  store.open(null);
  const first = store.mapKey;
  store.open(pin);

  expect(store.mapKey).not.toBe(first);
});

test('can confirm only once loaded and at rest', () => {
  store.open(null);
  expect(store.canConfirm).toBe(false);

  store.loaded();
  expect(store.canConfirm).toBe(true);

  store.moveStarted(true);
  expect(store.canConfirm).toBe(false);

  store.moveEnded(pin);
  expect(store.canConfirm).toBe(true);
});

test('the centre is where the map came to rest, to 6 decimals', () => {
  store.open(null);
  store.moveStarted(true);
  store.moveEnded({ latitude: 33.89610049, longitude: 35.47829951 });

  expect(store.center).toEqual(pin);
  expect(store.isMoving).toBe(false);
});

test('a failed load offers a retry from where the map was', () => {
  store.open(null);
  store.moveEnded(pin);
  store.failed();
  expect(store.status).toBe('failed');
  const key = store.mapKey;

  store.retry();

  expect(store.status).toBe('loading');
  expect(store.start).toEqual(pin);
  expect(store.mapKey).not.toBe(key);
});

test('retry does nothing unless the load failed', () => {
  store.open(null);
  store.loaded();
  const key = store.mapKey;

  store.retry();

  expect(store.status).toBe('ready');
  expect(store.mapKey).toBe(key);
});

test('a load or failure after closing is ignored', () => {
  store.open(null);
  store.close();
  store.loaded();
  store.failed();

  expect(store.status).toBe('closed');
});

test('a late failure does not undo a loaded map', () => {
  store.open(null);
  store.loaded();
  store.failed();

  expect(store.status).toBe('ready');
});

test('the hint shows on a loaded map until the first drag', () => {
  store.open(null);
  expect(store.showsHint).toBe(false);

  store.loaded();
  expect(store.showsHint).toBe(true);

  store.moveStarted(true);
  expect(store.showsHint).toBe(false);
});

test('the camera moving by itself keeps the hint', () => {
  store.open(null);
  store.loaded();

  store.moveStarted(false);
  store.moveEnded(BEIRUT);

  expect(store.showsHint).toBe(true);
});

test('a retry keeps the hint gone; a new opening brings it back', () => {
  store.open(null);
  store.moveStarted(true);
  store.failed();
  store.retry();
  store.loaded();
  expect(store.showsHint).toBe(false);

  store.open(null);
  store.loaded();
  expect(store.showsHint).toBe(true);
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

test('sign-out closes the shared picker and forgets the centre', () => {
  mapPickerStore.open(pin);
  mapPickerStore.loaded();

  signOut();

  expect(mapPickerStore.status).toBe('closed');
  expect(mapPickerStore.center).toEqual(BEIRUT);
});
