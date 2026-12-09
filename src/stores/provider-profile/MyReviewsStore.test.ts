import { beforeEach, expect, jest, test } from '@jest/globals';

import { getProvider, type ProviderDetails, type ProviderDetailsResponse } from '@/api/providers';
import type { User } from '@/api/users';
import { authStore } from '@/stores/auth/AuthStore';

import { MyReviewsStore, myReviewsStore } from './MyReviewsStore';

jest.mock('@/api/providers', () => ({ getProvider: jest.fn() }));
// Only the signed-in user and the sign-out hook are used; each test sets the user.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn(), user: null } }));

const getProviderMock = jest.mocked(getProvider);

const signedInProvider: User = {
  id: 'p-1',
  fullName: 'Maya Saab',
  email: 'maya@demo.fixify',
  phone: '+961 3 200 102',
  avatarUrl: null,
  isProvider: true,
};

// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

const provider: ProviderDetails = {
  id: 'p-1',
  fullName: 'Maya Saab',
  avatarUrl: null,
  area: 'Beirut',
  yearsExperience: 6,
  isAccepting: true,
  bio: null,
  phone: '+961 3 200 102',
  categories: [{ id: 1, name: 'Electrician', baseRate: '20.00' }],
  rating: { average: 4.5, count: 2 },
  reviews: [
    { id: 'v-2', rating: 5, comment: 'Quick and tidy', createdAt: '2026-11-07T10:15:00.000' },
    { id: 'v-1', rating: 4, comment: null, createdAt: '2026-11-05T18:02:11.400' },
  ],
  availability: [],
};

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  jest.resetAllMocks();
  authStore.user = signedInProvider;
  getProviderMock.mockResolvedValue({ provider });
});

test("load reads the provider's own profile and keeps the rating and reviews", async () => {
  const store = new MyReviewsStore();

  await store.load();

  expect(getProviderMock).toHaveBeenCalledWith('p-1');
  expect(store.rating).toEqual({ average: 4.5, count: 2 });
  expect(store.reviews).toEqual(provider.reviews);
  expect(store.hasLoaded).toBe(true);
  expect(store.isEmpty).toBe(false);
  expect(store.isTruncated).toBe(false);
  expect(store.isLoading).toBe(false);
});

test('no reviews is empty, not an error', async () => {
  getProviderMock.mockResolvedValue({
    provider: { ...provider, rating: { average: null, count: 0 }, reviews: [] },
  });
  const store = new MyReviewsStore();

  await store.load();

  expect(store.isEmpty).toBe(true);
  expect(store.error).toBeNull();
});

test('more reviews than the list holds is marked truncated', async () => {
  getProviderMock.mockResolvedValue({
    provider: { ...provider, rating: { average: 4.4, count: 27 } },
  });
  const store = new MyReviewsStore();

  await store.load();

  expect(store.isTruncated).toBe(true);
});

test.each([
  ['a rating of 0', { id: 'v-9', rating: 0, comment: null, createdAt: '2026-11-07T10:15:00.000' }],
  [
    'a fractional rating',
    { id: 'v-9', rating: 4.5, comment: null, createdAt: '2026-11-07T10:15:00.000' },
  ],
  ['a UTC date', { id: 'v-9', rating: 4, comment: null, createdAt: '2026-11-07T10:15:00.000Z' }],
])('%s becomes an error, not a review', async (_, review) => {
  getProviderMock.mockResolvedValue({ provider: { ...provider, reviews: [review] } });
  const store = new MyReviewsStore();

  await store.load();

  expect(store.error).toBe(GENERIC_MESSAGE);
  expect(store.reviews).toEqual([]);
  expect(store.hasLoaded).toBe(false);
});

test('signed out, nothing is fetched', async () => {
  authStore.user = null;
  const store = new MyReviewsStore();

  await store.load();

  expect(getProviderMock).not.toHaveBeenCalled();
});

test('an older response never overwrites a newer one', async () => {
  const first = deferred<ProviderDetailsResponse>();
  getProviderMock.mockReturnValueOnce(first.promise);
  const store = new MyReviewsStore();
  const older = store.load();
  const newer = store.load();
  await newer;

  first.resolve({ provider: { ...provider, rating: { average: 1, count: 1 } } });
  await older;

  expect(store.rating).toEqual({ average: 4.5, count: 2 });
});

test('sign-out during a load drops it', async () => {
  const answer = deferred<ProviderDetailsResponse>();
  getProviderMock.mockReturnValueOnce(answer.promise);
  const loading = myReviewsStore.load();

  signOut();
  answer.resolve({ provider });
  await loading;

  expect(myReviewsStore.rating).toBeNull();
  expect(myReviewsStore.reviews).toEqual([]);
  expect(myReviewsStore.isLoading).toBe(false);
});
