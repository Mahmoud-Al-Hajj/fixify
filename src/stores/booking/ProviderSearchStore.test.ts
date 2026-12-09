import { beforeEach, expect, jest, test } from '@jest/globals';

import {
  listProviders,
  type ListProvidersResponse,
  type ProviderSearchResult,
} from '@/api/providers';
import { ApiError } from '@/lib/apiClient';
import { PROVIDER_SORT } from '@/lib/enums';
import { authStore } from '@/stores/auth/AuthStore';

import { ProviderSearchStore, providerSearchStore } from './ProviderSearchStore';

jest.mock('@/api/providers', () => ({ listProviders: jest.fn() }));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));

const listProvidersMock = jest.mocked(listProviders);

// Captured before beforeEach resets the mocks: the module registers its
// reset once, when it is first imported.
const signOut = jest.mocked(authStore.onSignOut).mock.calls[0][0];

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

function provider(overrides: Partial<ProviderSearchResult> = {}): ProviderSearchResult {
  return {
    id: 'p-1',
    fullName: 'Rami Haddad',
    avatarUrl: null,
    area: 'Metn',
    yearsExperience: 8,
    isAccepting: true,
    baseRate: '25.00',
    rating: { average: 4.75, count: 12 },
    earliestSlot: '2026-10-20T09:00:00.000',
    ...overrides,
  };
}

const rami = provider();
const nadia = provider({ id: 'p-2', fullName: 'Nadia Khoury', baseRate: null, earliestSlot: null });

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  jest.resetAllMocks();
  listProvidersMock.mockResolvedValue({ providers: [rami, nadia] });
});

test('search sends the trade, district and sort, and stores the results', async () => {
  const store = new ProviderSearchStore();

  await store.search(3, 'Metn');

  expect(listProvidersMock).toHaveBeenCalledWith({ categoryId: 3, area: 'Metn', sort: 'rating' });
  expect(store.providers).toEqual([rami, nadia]);
  expect(store.resultCount).toBe(2);
  expect(store.hasLoaded).toBe(true);
  expect(store.isLoading).toBe(false);
  expect(store.error).toBeNull();
});

test('a session search sends its job length; a new length starts a new list', async () => {
  const store = new ProviderSearchStore();
  await store.search(3, 'Metn');

  await store.search(3, 'Metn', 90);

  expect(listProvidersMock).toHaveBeenLastCalledWith({
    categoryId: 3,
    area: 'Metn',
    durationMinutes: 90,
    sort: 'rating',
  });
  expect(store.durationMinutes).toBe(90);
});

test('with no district, all districts are searched', async () => {
  const store = new ProviderSearchStore();

  await store.search(3, null);

  expect(listProvidersMock).toHaveBeenCalledWith({
    categoryId: 3,
    area: undefined,
    sort: 'rating',
  });
});

test('a search with no results is empty', async () => {
  listProvidersMock.mockResolvedValue({ providers: [] });
  const store = new ProviderSearchStore();

  await store.search(3, 'Metn');

  expect(store.isEmpty).toBe(true);
});

test('setSort clears the list and searches again in the new order', async () => {
  const store = new ProviderSearchStore();
  await store.search(3, 'Metn');
  const next = deferred<ListProvidersResponse>();
  listProvidersMock.mockReturnValueOnce(next.promise);

  const sorting = store.setSort(PROVIDER_SORT.PRICE);

  expect(store.sort).toBe('price');
  expect(store.providers).toEqual([]);
  expect(store.hasLoaded).toBe(false);
  next.resolve({ providers: [nadia, rami] });
  await sorting;
  expect(listProvidersMock).toHaveBeenLastCalledWith({
    categoryId: 3,
    area: 'Metn',
    sort: 'price',
  });
  expect(store.providers).toEqual([nadia, rami]);
});

test('choosing the current sort again does not search', async () => {
  const store = new ProviderSearchStore();
  await store.search(3, 'Metn');

  await store.setSort(PROVIDER_SORT.RATING);

  expect(listProvidersMock).toHaveBeenCalledTimes(1);
});

test('the same search again keeps the list while it refetches', async () => {
  const store = new ProviderSearchStore();
  await store.search(3, 'Metn');
  const next = deferred<ListProvidersResponse>();
  listProvidersMock.mockReturnValueOnce(next.promise);

  const refetch = store.search(3, 'Metn');

  expect(store.providers).toEqual([rami, nadia]);
  expect(store.isLoading).toBe(true);
  next.resolve({ providers: [rami] });
  await refetch;
  expect(store.providers).toEqual([rami]);
});

test.each([
  ['trade', 4, 'Metn'],
  ['district', 3, 'Chouf'],
  ['district (all of them)', 3, null],
])('a different %s starts from an empty list', async (_, categoryId, area) => {
  const store = new ProviderSearchStore();
  await store.search(3, 'Metn');
  listProvidersMock.mockReturnValueOnce(deferred<ListProvidersResponse>().promise);

  void store.search(categoryId, area);

  expect(store.providers).toEqual([]);
  expect(store.hasLoaded).toBe(false);
  expect(store.isLoading).toBe(true);
});

test('refresh searches again with the same parameters', async () => {
  const store = new ProviderSearchStore();
  await store.search(3, 'Metn');

  await store.refresh();

  expect(listProvidersMock).toHaveBeenCalledTimes(2);
  expect(listProvidersMock).toHaveBeenLastCalledWith({
    categoryId: 3,
    area: 'Metn',
    sort: 'rating',
  });
});

test('refresh before any search does nothing', async () => {
  const store = new ProviderSearchStore();

  await store.refresh();

  expect(listProvidersMock).not.toHaveBeenCalled();
});

test('an older response arriving last does not overwrite the newer one', async () => {
  const first = deferred<ListProvidersResponse>();
  const second = deferred<ListProvidersResponse>();
  listProvidersMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  const store = new ProviderSearchStore();

  const firstSearch = store.search(3, 'Metn');
  const secondSearch = store.search(3, 'Chouf');
  second.resolve({ providers: [nadia] });
  await secondSearch;
  first.resolve({ providers: [rami] });
  await firstSearch;

  expect(store.providers).toEqual([nadia]);
  expect(store.area).toBe('Chouf');
  expect(store.isLoading).toBe(false);
});

test('a failed search reports the error', async () => {
  listProvidersMock.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  const store = new ProviderSearchStore();

  await store.search(3, 'Metn');

  expect(store.error).toBe('Could not reach');
  expect(store.hasLoaded).toBe(false);
  expect(store.isLoading).toBe(false);
});

test('a rejected district asks the customer to choose it again', async () => {
  listProvidersMock.mockRejectedValue(
    new ApiError(400, 'VALIDATION_FAILED', 'area: Invalid option'),
  );
  const store = new ProviderSearchStore();

  await store.search(3, 'Old District');

  expect(store.error).toBe(
    "We couldn't search in Old District. Choose your district again on Home.",
  );
});

test('a rejected search with no district gets the usual message', async () => {
  listProvidersMock.mockRejectedValue(
    new ApiError(400, 'VALIDATION_FAILED', 'categoryId: Too big'),
  );
  const store = new ProviderSearchStore();

  await store.search(70000, null);

  expect(store.error).toBe(
    "Some of the details you entered aren't valid. Check them and try again.",
  );
});

test.each([
  ['a price', provider({ baseRate: '25.5' })],
  ['a time', provider({ earliestSlot: '2026-10-20T09:00:00.000Z' })],
])('a result with a malformed %s is the generic error', async (_, broken) => {
  listProvidersMock.mockResolvedValue({ providers: [rami, broken] });
  const store = new ProviderSearchStore();

  await store.search(3, 'Metn');

  expect(store.error).toBe(GENERIC_MESSAGE);
  expect(store.providers).toEqual([]);
  expect(store.hasLoaded).toBe(false);
  expect(store.isLoading).toBe(false);
});

test('sign-out clears the search and drops a response still in flight', async () => {
  await providerSearchStore.search(3, 'Metn');
  await providerSearchStore.setSort(PROVIDER_SORT.AVAILABILITY);
  const inFlight = deferred<ListProvidersResponse>();
  listProvidersMock.mockReturnValueOnce(inFlight.promise);
  const refetch = providerSearchStore.refresh();

  signOut();
  inFlight.resolve({ providers: [rami] });
  await refetch;

  expect(providerSearchStore.providers).toEqual([]);
  expect(providerSearchStore.categoryId).toBeNull();
  expect(providerSearchStore.area).toBeNull();
  expect(providerSearchStore.sort).toBe('rating');
  expect(providerSearchStore.hasLoaded).toBe(false);
  expect(providerSearchStore.isLoading).toBe(false);
  expect(providerSearchStore.error).toBeNull();
});
