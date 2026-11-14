import { beforeEach, expect, jest, test } from '@jest/globals';
import * as ImagePicker from 'expo-image-picker';

import { pickFromLibrary, resizeFor, takeWithCamera } from './photos';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: {} }));

const picker = jest.mocked(ImagePicker);

function picked(...uris: string[]): ImagePicker.ImagePickerResult {
  return {
    canceled: false,
    assets: uris.map((uri) => ({ uri, width: 4000, height: 3000 })),
  };
}

beforeEach(() => {
  jest.resetAllMocks();
});

test('resizeFor brings the long edge down to 1280, keeping the shorter one free', () => {
  expect(resizeFor(4000, 3000)).toEqual({ width: 1280 });
  expect(resizeFor(3000, 4000)).toEqual({ height: 1280 });
  expect(resizeFor(2000, 2000)).toEqual({ width: 1280 });
});

test('resizeFor leaves a small photo, or one of unknown size, as it is', () => {
  expect(resizeFor(1280, 960)).toBeNull();
  expect(resizeFor(800, 600)).toBeNull();
  expect(resizeFor(0, 0)).toBeNull();
});

test('pickFromLibrary caps the result at the limit even if the picker ignores it', async () => {
  picker.launchImageLibraryAsync.mockResolvedValue(picked('a', 'b', 'c'));

  await expect(pickFromLibrary(2)).resolves.toEqual({ status: 'picked', uris: ['a', 'b'] });
  expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 2,
  });
});

test('takeWithCamera reports a refused permission without opening the camera', async () => {
  picker.requestCameraPermissionsAsync.mockResolvedValue({
    granted: false,
  } as ImagePicker.CameraPermissionResponse);

  await expect(takeWithCamera()).resolves.toEqual({ status: 'denied' });
  expect(picker.launchCameraAsync).not.toHaveBeenCalled();
});

test('a cancelled pick is reported as cancelled', async () => {
  picker.requestCameraPermissionsAsync.mockResolvedValue({
    granted: true,
  } as ImagePicker.CameraPermissionResponse);
  picker.launchCameraAsync.mockResolvedValue({ canceled: true, assets: null });

  await expect(takeWithCamera()).resolves.toEqual({ status: 'cancelled' });
});
