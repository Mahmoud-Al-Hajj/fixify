import { beforeEach, expect, jest, test } from '@jest/globals';

import {
  addRequestPhotos,
  listRequestPhotos,
  type RequestPhoto,
  type RequestPhotosResponse,
} from '@/api/requests';
import { ApiError } from '@/lib/apiClient';
import { compressPhoto, pickFromLibrary, takeWithCamera } from '@/lib/photos';
import { authStore } from '@/stores/auth/AuthStore';

import {
  CAMERA_DENIED_MESSAGE,
  JobPhotosStore,
  jobPhotosStore,
  MAX_JOB_PHOTOS,
  PHOTO_FAILED_MESSAGE,
} from './JobPhotosStore';

jest.mock('@/api/requests', () => ({
  addRequestPhotos: jest.fn(),
  listRequestPhotos: jest.fn(),
  requestPhotoSource: jest.fn(),
}));
jest.mock('@/lib/photos', () => ({
  compressPhoto: jest.fn(),
  pickFromLibrary: jest.fn(),
  takeWithCamera: jest.fn(),
}));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));

const listMock = jest.mocked(listRequestPhotos);
const addMock = jest.mocked(addRequestPhotos);
const pickMock = jest.mocked(pickFromLibrary);
const cameraMock = jest.mocked(takeWithCamera);
const compressMock = jest.mocked(compressPhoto);

// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

function photo(id: string, kind: RequestPhoto['kind']): RequestPhoto {
  return { id, kind, url: `/requests/r-1/photos/${id}`, createdAt: '2026-11-07T10:15:00.000' };
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  jest.resetAllMocks();
  listMock.mockResolvedValue({ photos: [photo('a', 'before'), photo('b', 'after')] });
  pickMock.mockResolvedValue({ status: 'picked', uris: ['file:///1.jpg', 'file:///2.jpg'] });
  compressMock.mockImplementation((uri) => Promise.resolve(`${uri}.small`));
  addMock.mockResolvedValue({ photos: [photo('c', 'before'), photo('d', 'before')] });
});

test('open loads the photos and groups them by kind', async () => {
  const store = new JobPhotosStore();

  await store.open('r-1');

  expect(listMock).toHaveBeenCalledWith('r-1');
  expect(store.photosByKind.before.map((p) => p.id)).toEqual(['a']);
  expect(store.photosByKind.after.map((p) => p.id)).toEqual(['b']);
  expect(store.photosByKind.extra).toEqual([]);
});

test('the compare pair is the first before photo and the newest after photo', async () => {
  listMock.mockResolvedValue({
    photos: [
      photo('b1', 'before'),
      photo('a1', 'after'),
      photo('x1', 'extra'),
      photo('b2', 'before'),
      photo('a2', 'after'),
    ],
  });
  const store = new JobPhotosStore();

  await store.open('r-1');

  expect(store.comparePair?.before.id).toBe('b1');
  expect(store.comparePair?.after.id).toBe('a2');
});

test('there is no compare pair without both a before and an after photo', async () => {
  const store = new JobPhotosStore();
  expect(store.comparePair).toBeNull();

  listMock.mockResolvedValue({ photos: [photo('b1', 'before'), photo('x1', 'extra')] });
  await store.open('r-1');
  expect(store.comparePair).toBeNull();

  listMock.mockResolvedValue({ photos: [photo('a1', 'after')] });
  await store.load();
  expect(store.comparePair).toBeNull();
});

test('an after photo sent later becomes the pair', async () => {
  const store = new JobPhotosStore();
  await store.open('r-1');
  addMock.mockResolvedValue({ photos: [photo('c', 'after')] });

  await store.addFromLibrary('after');

  expect(store.comparePair?.before.id).toBe('a');
  expect(store.comparePair?.after.id).toBe('c');
});

test('an unknown kind becomes an error, not a photo', async () => {
  listMock.mockResolvedValue({
    photos: [{ ...photo('a', 'before'), kind: 'sideways' as RequestPhoto['kind'] }],
  });
  const store = new JobPhotosStore();

  await store.open('r-1');

  expect(store.error).toBe(GENERIC_MESSAGE);
  expect(store.photos).toEqual([]);
});

test("a batch is compressed, sent once, and shows the server's photos", async () => {
  const store = new JobPhotosStore();
  await store.open('r-1');

  await store.addFromLibrary('before');

  expect(pickMock).toHaveBeenCalledWith(5);
  expect(addMock).toHaveBeenCalledWith('r-1', 'before', [
    'file:///1.jpg.small',
    'file:///2.jpg.small',
  ]);
  expect(store.photosByKind.before.map((p) => p.id)).toEqual(['a', 'c', 'd']);
  expect(store.sendingKind).toBeNull();
});

test('the batch is capped by the room left on the job', async () => {
  listMock.mockResolvedValue({
    photos: Array.from({ length: MAX_JOB_PHOTOS - 2 }, (_, i) => photo(`p${i}`, 'after')),
  });
  const store = new JobPhotosStore();
  await store.open('r-1');

  expect(store.isFull).toBe(false);

  await store.addFromLibrary('after');

  expect(pickMock).toHaveBeenCalledWith(2);
});

test('choosing a source opens the sheet for that kind, and picking one closes it', async () => {
  const store = new JobPhotosStore();
  await store.open('r-1');

  store.chooseSource('after');
  expect(store.sourceKind).toBe('after');
  store.closeSource();
  expect(store.sourceKind).toBeNull();

  store.chooseSource('before');
  await store.addFromLibrary('before');

  expect(store.sourceKind).toBeNull();
  expect(addMock).toHaveBeenCalledTimes(1);
});

test('no sheet opens while a batch is sending, and sign-out closes an open one', async () => {
  const store = new JobPhotosStore();
  await store.open('r-1');
  const pick = deferred<{ status: 'cancelled' }>();
  pickMock.mockReturnValueOnce(pick.promise);

  void store.addFromLibrary('before');
  store.chooseSource('after');
  expect(store.sourceKind).toBeNull();
  pick.resolve({ status: 'cancelled' });
  await pick.promise;

  store.chooseSource('after');
  expect(store.sourceKind).toBe('after');
  store.reset();
  expect(store.sourceKind).toBeNull();
});

test('a full job picks nothing', async () => {
  listMock.mockResolvedValue({
    photos: Array.from({ length: MAX_JOB_PHOTOS }, (_, i) => photo(`p${i}`, 'after')),
  });
  const store = new JobPhotosStore();
  await store.open('r-1');

  await store.addFromLibrary('after');

  expect(store.batchLimit).toBe(0);
  expect(store.isFull).toBe(true);
  expect(store.canAdd).toBe(false);
  expect(pickMock).not.toHaveBeenCalled();
});

test('a cancelled pick sends nothing and shows no error', async () => {
  pickMock.mockResolvedValue({ status: 'cancelled' });
  const store = new JobPhotosStore();
  await store.open('r-1');

  await store.addFromLibrary('before');

  expect(addMock).not.toHaveBeenCalled();
  expect(store.sendError).toBeNull();
});

test('a denied camera says how to allow it', async () => {
  cameraMock.mockResolvedValue({ status: 'denied' });
  const store = new JobPhotosStore();
  await store.open('r-1');

  await store.addFromCamera('after');

  expect(store.sendError).toBe(CAMERA_DENIED_MESSAGE);
  expect(addMock).not.toHaveBeenCalled();
});

test('a photo that cannot be compressed stops the batch', async () => {
  compressMock.mockRejectedValue(new Error('decode failed'));
  const store = new JobPhotosStore();
  await store.open('r-1');

  await store.addFromLibrary('before');

  expect(store.sendError).toBe(PHOTO_FAILED_MESSAGE);
  expect(addMock).not.toHaveBeenCalled();
});

test("a refused upload shows the server's message and keeps the photos as they were", async () => {
  addMock.mockRejectedValue(
    new ApiError(400, 'VALIDATION_FAILED', 'A request holds at most 30 photos; this one has 29'),
  );
  const store = new JobPhotosStore();
  await store.open('r-1');

  await store.addFromLibrary('before');

  expect(store.sendError).not.toBeNull();
  expect(store.photos.map((p) => p.id)).toEqual(['a', 'b']);
  expect(addMock).toHaveBeenCalledTimes(1);
});

test('a second batch while sending sends nothing', async () => {
  addMock.mockReturnValue(deferred<RequestPhotosResponse>().promise);
  const store = new JobPhotosStore();
  await store.open('r-1');
  expect(store.canAdd).toBe(true);

  void store.addFromLibrary('before');
  await store.addFromLibrary('after');

  expect(pickMock).toHaveBeenCalledTimes(1);
  expect(store.sendingKind).toBe('before');
  expect(store.canAdd).toBe(false);
});

test('sign-out while sending drops the answer', async () => {
  const answer = deferred<RequestPhotosResponse>();
  addMock.mockReturnValue(answer.promise);
  await jobPhotosStore.open('r-1');
  const sending = jobPhotosStore.addFromLibrary('before');
  await Promise.resolve();

  signOut();
  answer.resolve({ photos: [photo('c', 'before')] });
  await sending;

  expect(jobPhotosStore.jobId).toBeNull();
  expect(jobPhotosStore.photos).toEqual([]);
  expect(jobPhotosStore.sendingKind).toBeNull();
});
