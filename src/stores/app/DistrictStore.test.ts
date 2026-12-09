import { beforeEach, expect, jest, test } from '@jest/globals';
import { runInAction, when } from 'mobx';

import { listDistricts, type DistrictsResponse } from '@/api/districts';
import type { User } from '@/api/users';
import { ApiError } from '@/lib/apiClient';
import { LOAD_STATE } from '@/lib/loadState';
import { getItem, removeItem, setItem } from '@/lib/storage';
import { authStore } from '@/stores/auth/AuthStore';

import { DistrictStore, districtStore, selectedKey } from './DistrictStore';

jest.mock('@/api/districts', () => ({ listDistricts: jest.fn() }));
jest.mock('@/lib/storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
}));
// The signed-in user and the sign-out hook; the real store would restore a
// session.
jest.mock('@/stores/auth/AuthStore', () => {
  const { observable } = jest.requireActual<typeof import('mobx')>('mobx');
  return {
    authStore: observable(
      { user: null as { id: string } | null, onSignOut: jest.fn() },
      { onSignOut: false },
    ),
  };
});

const listDistrictsMock = jest.mocked(listDistricts);
const getItemMock = jest.mocked(getItem);
const setItemMock = jest.mocked(setItem);
const removeItemMock = jest.mocked(removeItem);

// Captured before beforeEach resets the mocks: the module registers its
// reset once, when it is first imported.
const signOut = jest.mocked(authStore.onSignOut).mock.calls[0][0];

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

const rana: User = {
  id: 'u-rana',
  fullName: 'Rana K',
  email: 'rana@example.com',
  phone: '70000000',
  avatarUrl: null,
  isProvider: false,
};

function signIn(user: User | null): void {
  runInAction(() => {
    authStore.user = user;
  });
}

async function hydratedStore(): Promise<DistrictStore> {
  const store = new DistrictStore();
  await when(() => store.isHydrated);
  return store;
}

beforeEach(() => {
  jest.resetAllMocks();
  getItemMock.mockResolvedValue(null);
  setItemMock.mockResolvedValue();
  removeItemMock.mockResolvedValue();
  signIn(rana);
});

test("hydrate restores the signed-in customer's district", async () => {
  getItemMock.mockResolvedValue('Metn');

  const store = await hydratedStore();

  expect(getItemMock).toHaveBeenCalledWith('customer.district:u-rana');
  expect(store.selected).toBe('Metn');
});

test('the old shared key is removed', () => {
  void new DistrictStore();

  expect(removeItemMock).toHaveBeenCalledWith('customer.district');
});

test('signed out, nothing is read and no district is selected', () => {
  signIn(null);

  const store = new DistrictStore();

  expect(getItemMock).not.toHaveBeenCalled();
  expect(store.selected).toBeNull();
  expect(store.isHydrated).toBe(false);
});

test('signing back in brings the district back; another account gets its own', async () => {
  getItemMock.mockImplementation((key) =>
    Promise.resolve(key === selectedKey('u-rana') ? 'Metn' : null),
  );
  const store = await hydratedStore();

  store.reset();
  signIn(null);
  expect(store.selected).toBeNull();

  signIn({ ...rana, id: 'u-other' });
  await when(() => store.isHydrated);
  expect(store.selected).toBeNull();

  signIn(null);
  signIn(rana);
  await when(() => store.isHydrated);
  expect(store.selected).toBe('Metn');
});

test("an earlier sign-in's read arriving last is dropped", async () => {
  const first = deferred<string | null>();
  // By key: every live store reacts to a sign-in, so call order can't be used.
  getItemMock.mockImplementation((key) =>
    key === selectedKey('u-rana') ? first.promise : Promise.resolve('Chouf'),
  );
  const store = new DistrictStore();

  signIn({ ...rana, id: 'u-other' });
  await when(() => store.isHydrated);
  first.resolve('Metn');
  await first.promise;

  expect(store.selected).toBe('Chouf');
});

test('with nothing stored, no district is selected', async () => {
  const store = await hydratedStore();

  expect(store.selected).toBeNull();
});

test('unreadable storage starts with no district', async () => {
  getItemMock.mockRejectedValue(new Error('storage unavailable'));

  const store = await hydratedStore();

  expect(store.selected).toBeNull();
});

test('a reset while hydrating is not undone by the stored value', async () => {
  const stored = deferred<string | null>();
  getItemMock.mockReturnValue(stored.promise);
  const store = new DistrictStore();

  store.reset();
  stored.resolve('Metn');
  await when(() => store.isHydrated);

  expect(store.selected).toBeNull();
});

test('a choice made while hydrating is kept', async () => {
  const stored = deferred<string | null>();
  getItemMock.mockReturnValue(stored.promise);
  const store = new DistrictStore();

  store.select('Chouf');
  stored.resolve('Metn');
  await when(() => store.isHydrated);

  expect(store.selected).toBe('Chouf');
});

test("select keeps the district and stores it under the customer's key", async () => {
  const store = await hydratedStore();

  store.select('Chouf');

  expect(store.selected).toBe('Chouf');
  expect(setItemMock).toHaveBeenCalledWith('customer.district:u-rana', 'Chouf');
});

test('a failed write keeps the selection for this session', async () => {
  setItemMock.mockRejectedValue(new Error('storage full'));
  const store = await hydratedStore();

  store.select('Chouf');
  await Promise.resolve();

  expect(store.selected).toBe('Chouf');
});

test('load stores the districts', async () => {
  listDistrictsMock.mockResolvedValue({ districts: ['Beirut', 'Metn'] });
  const store = await hydratedStore();

  await store.load();

  expect(store.districts).toEqual(['Beirut', 'Metn']);
  expect(store.hasLoaded).toBe(true);
  expect(store.isLoading).toBe(false);
});

test('a failed load reports the error', async () => {
  listDistrictsMock.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  const store = await hydratedStore();

  await store.load();

  expect(store.error).toBe('Could not reach');
  expect(store.hasLoaded).toBe(false);
  expect(store.isLoading).toBe(false);
});

test('loadState follows the loads, and a failed reload keeps the list', async () => {
  const store = await hydratedStore();
  expect(store.loadState).toBe(LOAD_STATE.LOADING);

  listDistrictsMock.mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  await store.load();
  expect(store.loadState).toBe(LOAD_STATE.ERROR);

  listDistrictsMock.mockResolvedValueOnce({ districts: ['Beirut'] });
  await store.load();
  expect(store.loadState).toBe(LOAD_STATE.READY);

  listDistrictsMock.mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  await store.load();
  expect(store.loadState).toBe(LOAD_STATE.READY);
  expect(store.districts).toEqual(['Beirut']);
});

test('an older response arriving last does not overwrite the newer one', async () => {
  const first = deferred<DistrictsResponse>();
  listDistrictsMock
    .mockReturnValueOnce(first.promise)
    .mockResolvedValueOnce({ districts: ['Beirut', 'Metn'] });
  const store = await hydratedStore();

  const firstLoad = store.load();
  await store.load();
  first.resolve({ districts: ['Beirut'] });
  await firstLoad;

  expect(store.districts).toEqual(['Beirut', 'Metn']);
});

test('reset clears the selection from memory only, keeping the list', async () => {
  listDistrictsMock.mockResolvedValue({ districts: ['Beirut', 'Metn'] });
  const store = await hydratedStore();
  await store.load();
  store.select('Metn');

  store.reset();

  expect(store.selected).toBeNull();
  expect(removeItemMock).not.toHaveBeenCalledWith(selectedKey('u-rana'));
  expect(store.districts).toEqual(['Beirut', 'Metn']);
});

test('signing out resets the shared store', () => {
  districtStore.select('Metn');

  signOut();

  expect(districtStore.selected).toBeNull();
});
