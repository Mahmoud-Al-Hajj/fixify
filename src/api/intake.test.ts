import { beforeEach, expect, jest, test } from '@jest/globals';

import { apiRequest } from '@/lib/apiClient';

import { addIntakeMessage, createIntakeSession, getIntakeSession } from './intake';

jest.mock('@/lib/apiClient', () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

beforeEach(() => {
  jest.restoreAllMocks();
  jest.resetAllMocks();
});

test('createIntakeSession sends the text and each photo as multipart, with the upload timeout', async () => {
  const append = jest.spyOn(FormData.prototype, 'append');

  await createIntakeSession({
    body: 'Water under the kitchen sink',
    photoUris: ['file:///a.jpg', 'file:///b.jpg'],
  });

  const [path, options] = apiRequestMock.mock.calls[0];
  expect(path).toBe('/intake-sessions');
  expect(options).toMatchObject({ method: 'POST', timeoutMs: 60_000 });
  expect(options?.body).toBeInstanceOf(FormData);
  expect(append.mock.calls).toEqual([
    ['body', 'Water under the kitchen sink'],
    ['photos', { uri: 'file:///a.jpg', name: 'photo-1.jpg', type: 'image/jpeg' }],
    ['photos', { uri: 'file:///b.jpg', name: 'photo-2.jpg', type: 'image/jpeg' }],
  ]);
});

test('a photo-only turn leaves the body field out', async () => {
  const append = jest.spyOn(FormData.prototype, 'append');

  await addIntakeMessage('s-1', { body: null, photoUris: ['file:///a.jpg'] });

  const [path, options] = apiRequestMock.mock.calls[0];
  expect(path).toBe('/intake-sessions/s-1/messages');
  expect(options).toMatchObject({ method: 'POST', timeoutMs: 60_000 });
  expect(append.mock.calls.map(([field]) => field)).toEqual(['photos']);
});

test('getIntakeSession reads the session with the default timeout', async () => {
  await getIntakeSession('s-1');

  expect(apiRequestMock).toHaveBeenCalledWith('/intake-sessions/s-1');
});
