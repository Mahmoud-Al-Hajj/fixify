import { beforeEach, expect, jest, test } from '@jest/globals';
import * as Location from 'expo-location';

import { lastKnownPoint, locate } from './location';

jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));

const mocked = jest.mocked(Location);
const granted = { granted: true } as Location.LocationPermissionResponse;
const denied = { granted: false } as Location.LocationPermissionResponse;
const position = {
  coords: { latitude: 33.8961, longitude: 35.4783 },
  timestamp: 0,
} as Location.LocationObject;
const hamra = { latitude: 33.8961, longitude: 35.4783 };

beforeEach(() => {
  jest.resetAllMocks();
});

test('a recent position, when location is already allowed', async () => {
  mocked.getForegroundPermissionsAsync.mockResolvedValue(granted);
  mocked.getLastKnownPositionAsync.mockResolvedValue(position);

  await expect(lastKnownPoint()).resolves.toEqual(hamra);
  expect(mocked.getLastKnownPositionAsync).toHaveBeenCalledWith({
    maxAge: 300000,
    requiredAccuracy: 100,
  });
});

test('never asks for permission on its own', async () => {
  mocked.getForegroundPermissionsAsync.mockResolvedValue(denied);

  await expect(lastKnownPoint()).resolves.toBeNull();
  expect(mocked.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  expect(mocked.getLastKnownPositionAsync).not.toHaveBeenCalled();
});

test('no recent position, or one that cannot be read, is null', async () => {
  mocked.getForegroundPermissionsAsync.mockResolvedValue(granted);
  mocked.getLastKnownPositionAsync.mockResolvedValueOnce(null);
  await expect(lastKnownPoint()).resolves.toBeNull();

  mocked.getLastKnownPositionAsync.mockRejectedValueOnce(new Error('unavailable'));
  await expect(lastKnownPoint()).resolves.toBeNull();
});

test('locate asks, then reads a precise position', async () => {
  mocked.requestForegroundPermissionsAsync.mockResolvedValue(granted);
  mocked.hasServicesEnabledAsync.mockResolvedValue(true);
  mocked.getCurrentPositionAsync.mockResolvedValue(position);

  await expect(locate()).resolves.toEqual({ kind: 'found', point: hamra });
  expect(mocked.getCurrentPositionAsync).toHaveBeenCalledWith({ accuracy: 4 });
});

test('locate reports a refusal', async () => {
  mocked.requestForegroundPermissionsAsync.mockResolvedValue(denied);

  await expect(locate()).resolves.toEqual({ kind: 'denied' });
  expect(mocked.getCurrentPositionAsync).not.toHaveBeenCalled();
});

test("locate reports the phone's location off", async () => {
  mocked.requestForegroundPermissionsAsync.mockResolvedValue(granted);
  mocked.hasServicesEnabledAsync.mockResolvedValue(false);

  await expect(locate()).resolves.toEqual({ kind: 'off' });
});

test('locate reports a position that cannot be read', async () => {
  mocked.requestForegroundPermissionsAsync.mockResolvedValue(granted);
  mocked.hasServicesEnabledAsync.mockResolvedValue(true);
  mocked.getCurrentPositionAsync.mockRejectedValue(new Error('Current location is unavailable'));

  await expect(locate()).resolves.toEqual({ kind: 'unavailable' });
});
