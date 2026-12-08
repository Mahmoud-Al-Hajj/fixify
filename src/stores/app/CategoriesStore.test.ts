import { beforeEach, expect, jest, test } from '@jest/globals';

import { listCategories, type CategoriesResponse } from '@/api/categories';
import { ApiError } from '@/lib/apiClient';
import { LOAD_STATE } from '@/lib/loadState';

import { CategoriesStore } from './CategoriesStore';

jest.mock('@/api/categories', () => ({ listCategories: jest.fn() }));

const listCategoriesMock = jest.mocked(listCategories);

const electrician = { id: 1, name: 'Electrician' };
const plumber = { id: 2, name: 'Plumber' };

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  jest.resetAllMocks();
});

test('load stores the categories', async () => {
  listCategoriesMock.mockResolvedValue({ categories: [electrician, plumber] });
  const store = new CategoriesStore();

  await store.load();

  expect(store.categories).toEqual([electrician, plumber]);
  expect(store.hasLoaded).toBe(true);
  expect(store.isLoading).toBe(false);
  expect(store.error).toBeNull();
});

test('a failed load reports the error', async () => {
  listCategoriesMock.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  const store = new CategoriesStore();

  await store.load();

  expect(store.error).toBe('Could not reach');
  expect(store.hasLoaded).toBe(false);
  expect(store.isLoading).toBe(false);
});

test('loadState follows the loads, and a failed reload keeps the list', async () => {
  const store = new CategoriesStore();
  expect(store.loadState).toBe(LOAD_STATE.LOADING);

  listCategoriesMock.mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  await store.load();
  expect(store.loadState).toBe(LOAD_STATE.ERROR);

  listCategoriesMock.mockResolvedValueOnce({ categories: [electrician] });
  await store.load();
  expect(store.loadState).toBe(LOAD_STATE.READY);

  listCategoriesMock.mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  await store.load();
  expect(store.loadState).toBe(LOAD_STATE.READY);
  expect(store.categories).toEqual([electrician]);
});

test('loadState is empty when the server lists no trades', async () => {
  listCategoriesMock.mockResolvedValue({ categories: [] });
  const store = new CategoriesStore();

  await store.load();

  expect(store.loadState).toBe(LOAD_STATE.EMPTY);
});

test('an older response arriving last does not overwrite the newer one', async () => {
  const first = deferred<CategoriesResponse>();
  const second = deferred<CategoriesResponse>();
  listCategoriesMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  const store = new CategoriesStore();

  const firstLoad = store.load();
  const secondLoad = store.load();
  second.resolve({ categories: [plumber] });
  await secondLoad;
  first.resolve({ categories: [electrician] });
  await firstLoad;

  expect(store.categories).toEqual([plumber]);
  expect(store.isLoading).toBe(false);
});

test('an older failure arriving last does not replace the newer result', async () => {
  const first = deferred<CategoriesResponse>();
  listCategoriesMock
    .mockReturnValueOnce(first.promise)
    .mockResolvedValueOnce({ categories: [plumber] });
  const store = new CategoriesStore();

  const firstLoad = store.load();
  await store.load();
  first.reject(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  await firstLoad;

  expect(store.error).toBeNull();
  expect(store.categories).toEqual([plumber]);
});
