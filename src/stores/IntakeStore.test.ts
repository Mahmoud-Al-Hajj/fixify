import { beforeEach, expect, jest, test } from '@jest/globals';

import {
  addIntakeMessage,
  createIntakeSession,
  getIntakeSession,
  type IntakeMessage,
  type IntakeSession,
} from '@/api/intake';
import { ApiError } from '@/lib/apiClient';
import { compressPhoto, pickFromLibrary, takeWithCamera } from '@/lib/photos';
import { authStore } from '@/stores/AuthStore';

import { IntakeStore, intakeStore } from './IntakeStore';

jest.mock('@/api/intake', () => ({
  createIntakeSession: jest.fn(),
  addIntakeMessage: jest.fn(),
  getIntakeSession: jest.fn(),
}));
jest.mock('@/lib/photos', () => ({
  pickFromLibrary: jest.fn(),
  takeWithCamera: jest.fn(),
  compressPhoto: jest.fn(),
}));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));

const createMock = jest.mocked(createIntakeSession);
const addMock = jest.mocked(addIntakeMessage);
const getMock = jest.mocked(getIntakeSession);
const pickMock = jest.mocked(pickFromLibrary);
const cameraMock = jest.mocked(takeWithCamera);
const compressMock = jest.mocked(compressPhoto);

// Captured before beforeEach resets the mocks: the module registers its
// reset once, when it is first imported.
const signOut = jest.mocked(authStore.onSignOut).mock.calls[0][0];

const NETWORK_ERROR = new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.');

function message(id: number, body: string | null, photoCount = 0): IntakeMessage {
  return {
    id,
    sender: 'customer',
    body,
    createdAt: '2026-10-18T15:02:11.000',
    photos: Array.from({ length: photoCount }, (_, index) => ({
      id: id * 100 + index,
      url: `/intake-sessions/s-1/photos/${id * 100 + index}`,
    })),
  };
}

function session(messages: IntakeMessage[]): { session: IntakeSession } {
  return {
    session: {
      id: 's-1',
      aiStatus: 'none',
      diagnosis: null,
      requestId: null,
      createdAt: '2026-10-18T15:02:11.000',
      messages,
    },
  };
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

// A store whose session already holds these messages.
async function storeWith(messages: IntakeMessage[]): Promise<IntakeStore> {
  const store = new IntakeStore();
  store.setDraftText('first');
  createMock.mockResolvedValueOnce({
    session: { id: 's-1', aiStatus: 'none', createdAt: '2026-10-18T15:02:11.000' },
  });
  getMock.mockResolvedValueOnce(session(messages));
  await store.send();
  return store;
}

function pickPhotos(...uris: string[]): void {
  pickMock.mockResolvedValueOnce({ status: 'picked', uris });
}

beforeEach(() => {
  jest.resetAllMocks();
  compressMock.mockImplementation((uri) => Promise.resolve(`${uri}.small.jpg`));
});

test('the first send creates the session, then reads the conversation from the server', async () => {
  const store = new IntakeStore();
  store.setDraftText('  Water under the kitchen sink  ');
  pickPhotos('file:///a');
  await store.addFromLibrary();
  createMock.mockResolvedValue({
    session: { id: 's-1', aiStatus: 'none', createdAt: '2026-10-18T15:02:11.000' },
  });
  getMock.mockResolvedValue(session([message(1, 'Water under the kitchen sink', 1)]));

  await store.send();

  expect(createMock).toHaveBeenCalledWith({
    body: 'Water under the kitchen sink',
    photoUris: ['file:///a.small.jpg'],
  });
  expect(getMock).toHaveBeenCalledWith('s-1');
  expect(store.sessionId).toBe('s-1');
  expect(store.messages).toEqual([message(1, 'Water under the kitchen sink', 1)]);
  expect(store.draftText).toBe('');
  expect(store.draftPhotos).toEqual([]);
  expect(store.isSending).toBe(false);
});

test('a later send appends the message the server returned, without reading the session again', async () => {
  const store = await storeWith([message(1, 'first')]);
  store.setDraftText('It drips faster at night');
  addMock.mockResolvedValue({ message: message(2, 'It drips faster at night') });

  await store.send();

  expect(addMock).toHaveBeenCalledWith('s-1', {
    body: 'It drips faster at night',
    photoUris: [],
  });
  expect(getMock).toHaveBeenCalledTimes(1);
  expect(store.messagesNewestFirst.map((m) => m.id)).toEqual([2, 1]);
  expect(store.draftText).toBe('');
});

test('a failed send keeps the text and photos and shows why', async () => {
  const store = await storeWith([message(1, 'first')]);
  store.setDraftText('Here is the pipe');
  pickPhotos('file:///pipe');
  await store.addFromLibrary();
  addMock.mockRejectedValue(NETWORK_ERROR);

  await store.send();

  expect(store.sendError).toBe('Could not reach the server.');
  expect(store.draftText).toBe('Here is the pipe');
  expect(store.draftPhotos.map((photo) => photo.uri)).toEqual(['file:///pipe.small.jpg']);
  expect(store.messages).toHaveLength(1);
  expect(store.canSend).toBe(true);
});

test('when the session is created but reading it fails, the draft is gone and sending waits for a reload', async () => {
  const store = new IntakeStore();
  store.setDraftText('Water under the sink');
  createMock.mockResolvedValue({
    session: { id: 's-1', aiStatus: 'none', createdAt: '2026-10-18T15:02:11.000' },
  });
  getMock.mockRejectedValueOnce(NETWORK_ERROR);

  await store.send();

  expect(store.sessionId).toBe('s-1');
  expect(store.draftText).toBe('');
  expect(store.sendError).toBeNull();
  expect(store.loadError).toBe('Could not reach the server.');
  store.setDraftText('More detail');
  expect(store.canSend).toBe(false);
  expect(store.canAddPhotos).toBe(false);

  getMock.mockResolvedValueOnce(session([message(1, 'Water under the sink')]));
  await store.load();

  expect(store.loadError).toBeNull();
  expect(store.messages).toHaveLength(1);
  expect(store.canSend).toBe(true);
});

test('a second send while one is in flight does nothing', async () => {
  const store = await storeWith([message(1, 'first')]);
  store.setDraftText('Second');
  const response = deferred<{ message: IntakeMessage }>();
  addMock.mockReturnValue(response.promise);

  const first = store.send();
  const second = store.send();
  response.resolve({ message: message(2, 'Second') });
  await Promise.all([first, second]);

  expect(addMock).toHaveBeenCalledTimes(1);
  expect(store.messages).toHaveLength(2);
});

test('a message holds at most 5 photos', async () => {
  const store = new IntakeStore();
  pickPhotos('1', '2', '3');
  await store.addFromLibrary();
  expect(pickMock).toHaveBeenLastCalledWith(5);

  pickPhotos('4', '5');
  await store.addFromLibrary();
  expect(pickMock).toHaveBeenLastCalledWith(2);

  expect(store.draftPhotos).toHaveLength(5);
  expect(store.photosLeft).toBe(0);
  expect(store.canAddPhotos).toBe(false);
  await store.addFromLibrary();
  await store.addFromCamera();
  expect(pickMock).toHaveBeenCalledTimes(2);
  expect(cameraMock).not.toHaveBeenCalled();

  store.removePhoto(store.draftPhotos[0].key);
  expect(store.photosLeft).toBe(1);
});

test('a session holds at most 20 photos, counting the ones already sent', async () => {
  const store = await storeWith([
    message(1, 'first', 5),
    message(2, null, 5),
    message(3, null, 5),
    message(4, null, 3),
  ]);
  expect(store.sessionPhotoCount).toBe(18);
  expect(store.photosLeft).toBe(2);

  pickPhotos('a', 'b');
  await store.addFromLibrary();

  expect(pickMock).toHaveBeenCalledWith(2);
  expect(store.photosLeft).toBe(0);
  expect(store.canAddPhotos).toBe(false);
});

test('a refused camera permission says how to allow it and adds nothing', async () => {
  const store = new IntakeStore();
  cameraMock.mockResolvedValue({ status: 'denied' });

  await store.addFromCamera();

  expect(store.sendError).toBe('Allow camera access in Settings to take a photo.');
  expect(store.draftPhotos).toEqual([]);
  expect(store.isAddingPhotos).toBe(false);
});

test('a photo that fails to compress is left out and the others are kept', async () => {
  const store = new IntakeStore();
  pickPhotos('a', 'broken', 'c');
  compressMock.mockImplementation((uri) =>
    uri === 'broken'
      ? Promise.reject(new Error('decode failed'))
      : Promise.resolve(`${uri}.small.jpg`),
  );

  await store.addFromLibrary();

  expect(store.draftPhotos.map((photo) => photo.uri)).toEqual(['a.small.jpg', 'c.small.jpg']);
  expect(store.sendError).toBe("We couldn't add a photo. Try again.");
});

test('a message over 2000 characters is not sent', async () => {
  const store = new IntakeStore();
  store.setDraftText('x'.repeat(2001));

  expect(store.textError).toBe('Message must be 2000 characters or fewer');
  expect(store.canSend).toBe(false);
  await store.send();
  expect(createMock).not.toHaveBeenCalled();
});

test('a load that started before a send does not drop the sent message', async () => {
  const store = await storeWith([message(1, 'first')]);
  const staleLoad = deferred<{ session: IntakeSession }>();
  getMock.mockReturnValueOnce(staleLoad.promise);
  const loading = store.load();
  store.setDraftText('Second');
  addMock.mockResolvedValue({ message: message(2, 'Second') });

  await store.send();
  staleLoad.resolve(session([message(1, 'first')]));
  await loading;

  expect(store.messages.map((m) => m.id)).toEqual([1, 2]);
  expect(store.isLoading).toBe(false);
});

test('sign-out during a send clears everything, and the send never lands', async () => {
  const store = await storeWith([message(1, 'first')]);
  store.setDraftText('Second');
  const response = deferred<{ message: IntakeMessage }>();
  addMock.mockReturnValue(response.promise);

  const sending = store.send();
  store.reset();
  response.resolve({ message: message(2, 'Second') });
  await sending;

  expect(store.sessionId).toBeNull();
  expect(store.messages).toEqual([]);
  expect(store.draftText).toBe('');
  expect(store.isSending).toBe(false);
});

test('the shared store resets on sign-out', async () => {
  intakeStore.setDraftText('Water under the sink');

  signOut();

  expect(intakeStore.draftText).toBe('');
});
