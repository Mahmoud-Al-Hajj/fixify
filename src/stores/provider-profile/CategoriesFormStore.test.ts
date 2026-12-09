import { beforeEach, expect, jest, test } from '@jest/globals';
import { runInAction } from 'mobx';

import {
  replaceOwnCategories,
  type OfferedCategory,
  type ReplaceOwnCategoriesResponse,
} from '@/api/providers';
import { ApiError } from '@/lib/apiClient';
import { authStore } from '@/stores/auth/AuthStore';
import { availabilityStore } from '@/stores/provider-profile/AvailabilityStore';
import { categoriesStore } from '@/stores/app/CategoriesStore';

import { CategoriesFormStore, categoriesFormStore, NO_TRADE_MESSAGE } from './CategoriesFormStore';

jest.mock('@/api/providers', () => ({
  getProvider: jest.fn(),
  updateOwnProvider: jest.fn(),
  replaceOwnCategories: jest.fn(),
}));
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn(), user: null } }));

const replaceMock = jest.mocked(replaceOwnCategories);

// Captured before beforeEach resets the mocks: AvailabilityStore registers
// first, then this store.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const plumbing: OfferedCategory = { id: 2, name: 'Plumbing', baseRate: '35.00' };
const electrical: OfferedCategory = { id: 1, name: 'Electrical', baseRate: null };

function seedProfile(categories: OfferedCategory[]): void {
  runInAction(() => {
    availabilityStore.profile = {
      id: 'p1',
      fullName: 'Test Provider',
      avatarUrl: null,
      area: null,
      yearsExperience: null,
      isAccepting: true,
      bio: null,
      phone: '70000000',
      categories,
      rating: { average: null, count: 0 },
      reviews: [],
      availability: [],
    };
  });
}

function opened(categories: OfferedCategory[] = [plumbing, electrical]): CategoriesFormStore {
  seedProfile(categories);
  const store = new CategoriesFormStore();
  store.open();
  return store;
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
  availabilityStore.reset();
  replaceMock.mockResolvedValue({ categories: [] });
});

test('the form opens on the stored trades and rates, a missing rate blank', () => {
  const store = opened();

  expect(store.selectedIds).toEqual([2, 1]);
  expect(store.rateOf(2)).toBe('35.00');
  expect(store.rateOf(1)).toBe('');
  expect(store.isSelected(2)).toBe(true);
  expect(store.isSelected(9)).toBe(false);
});

test('the ticked trades come in the catalogue order', () => {
  runInAction(() => {
    categoriesStore.categories = [
      { id: 1, name: 'Electrical' },
      { id: 2, name: 'Plumbing' },
      { id: 3, name: 'Appliances' },
    ];
  });
  const store = opened([plumbing]);

  store.toggle(1);

  expect(store.selectedCategories.map(({ id }) => id)).toEqual([1, 2]);
});

test('opening again drops edits and shown problems', () => {
  const store = opened();
  store.toggle(2);
  store.toggle(1);
  void store.submit();
  expect(store.selectionError).toBe(NO_TRADE_MESSAGE);

  store.open();

  expect(store.selectedIds).toEqual([2, 1]);
  expect(store.selectionError).toBeNull();
});

test('every kept trade sends its rate; a blank one sends null', async () => {
  const store = opened();
  store.setRate(1, ' 20.5 ');
  store.setRate(2, '  ');

  const ok = await store.submit();

  expect(ok).toBe(true);
  expect(replaceMock).toHaveBeenCalledWith({
    categories: [
      { categoryId: 2, baseRate: null },
      { categoryId: 1, baseRate: '20.5' },
    ],
  });
});

test('an unticked trade is not sent, and ticking it again brings its rate back', async () => {
  const store = opened();

  store.toggle(2);
  await store.submit();
  expect(replaceMock).toHaveBeenLastCalledWith({
    categories: [{ categoryId: 1, baseRate: null }],
  });

  store.toggle(2);
  expect(store.rateOf(2)).toBe('35.00');
});

test('no trade ticked shows the problem and sends nothing', async () => {
  const store = opened([plumbing]);
  store.toggle(2);
  expect(store.selectionError).toBeNull();

  const ok = await store.submit();

  expect(ok).toBe(false);
  expect(store.selectionError).toBe(NO_TRADE_MESSAGE);
  expect(replaceMock).not.toHaveBeenCalled();
});

test('a zero or malformed rate shows on its trade from the first Save and sends nothing', async () => {
  const store = opened();
  store.setRate(2, '0');
  store.setRate(1, 'abc');
  expect(store.rateErrors).toEqual({});

  const ok = await store.submit();

  expect(ok).toBe(false);
  expect(store.rateErrors).toEqual({
    2: 'The price must be more than 0',
    1: 'Enter a price like 40 or 40.50',
  });
  expect(replaceMock).not.toHaveBeenCalled();
});

test('a bad rate on an unticked trade does not block the save', async () => {
  const store = opened();
  store.setRate(2, 'abc');
  store.toggle(2);

  expect(await store.submit()).toBe(true);
});

test('a saved set replaces the profile trades with what the server stored', async () => {
  const stored = [electrical, { ...plumbing, baseRate: '40.00' }];
  replaceMock.mockResolvedValue({ categories: stored });
  const store = opened();
  store.setRate(2, '40');

  await store.submit();

  expect(availabilityStore.profile?.categories).toEqual(stored);
});

// docs/decisions.md, "A form that leaves on success stays submitting".
test('a stored save stays submitting until the form opens again', async () => {
  const store = opened();

  expect(await store.submit()).toBe(true);
  expect(store.isSubmitting).toBe(true);

  store.open();

  expect(store.isSubmitting).toBe(false);
});

test('a visit opened while a save waits stays blocked until it answers', async () => {
  const pending = deferred<ReplaceOwnCategoriesResponse>();
  replaceMock.mockReturnValue(pending.promise);
  const store = opened();
  const submitted = store.submit();

  store.open();

  expect(store.isSubmitting).toBe(true);
  pending.resolve({ categories: [plumbing] });
  await submitted;
  store.open();
  expect(store.isSubmitting).toBe(false);
});

test("a refused save keeps the form and the profile, and shows the server's message", async () => {
  replaceMock.mockRejectedValue(
    new ApiError(400, 'VALIDATION_FAILED', 'Unknown category id(s): 2'),
  );
  const store = opened();
  store.setRate(2, '40');

  const ok = await store.submit();

  expect(ok).toBe(false);
  expect(store.error).not.toBeNull();
  expect(store.rateOf(2)).toBe('40');
  expect(availabilityStore.profile?.categories).toEqual([plumbing, electrical]);
  expect(store.isSubmitting).toBe(false);
});

test('a second submit while saving sends nothing', async () => {
  replaceMock.mockReturnValue(deferred<ReplaceOwnCategoriesResponse>().promise);
  const store = opened();

  void store.submit();
  const second = await store.submit();

  expect(second).toBe(false);
  expect(replaceMock).toHaveBeenCalledTimes(1);
});

test('sign-out while saving drops the answer and clears the form', async () => {
  const pending = deferred<ReplaceOwnCategoriesResponse>();
  replaceMock.mockReturnValue(pending.promise);
  seedProfile([plumbing]);
  categoriesFormStore.open();

  const submit = categoriesFormStore.submit();
  signOut();
  pending.resolve({ categories: [electrical] });

  expect(await submit).toBe(false);
  expect(categoriesFormStore.selectedIds).toEqual([]);
  expect(categoriesFormStore.isSubmitting).toBe(false);
});
