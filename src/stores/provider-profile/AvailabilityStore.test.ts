import { beforeEach, expect, jest, test } from '@jest/globals';

import {
  getProvider,
  updateOwnProvider,
  type ProviderDetails,
  type ProviderDetailsResponse,
} from '@/api/providers';
import type { User } from '@/api/users';
import { ApiError } from '@/lib/apiClient';
import { authStore } from '@/stores/auth/AuthStore';

import { AvailabilityStore, availabilityStore } from './AvailabilityStore';

jest.mock('@/api/providers', () => ({ getProvider: jest.fn(), updateOwnProvider: jest.fn() }));
// Only the signed-in user and the sign-out hook are used; each test sets the user.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn(), user: null } }));

const getProviderMock = jest.mocked(getProvider);
const updateOwnProviderMock = jest.mocked(updateOwnProvider);

// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const signedInProvider: User = {
  id: 'p-1',
  fullName: 'Maya Saab',
  email: 'maya@demo.fixify',
  phone: '+961 3 200 102',
  avatarUrl: null,
  isProvider: true,
};

const provider: ProviderDetails = {
  id: 'p-1',
  fullName: 'Maya Saab',
  avatarUrl: null,
  area: 'Beirut',
  yearsExperience: 6,
  isAccepting: true,
  bio: null,
  phone: '+961 3 200 102',
  categories: [],
  rating: { average: null, count: 0 },
  reviews: [],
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
  updateOwnProviderMock.mockResolvedValue({ provider: { ...provider, isAccepting: false } });
});

test('load reads whether the provider takes new jobs from their own profile', async () => {
  const store = new AvailabilityStore();

  await store.load();

  expect(getProviderMock).toHaveBeenCalledWith('p-1');
  expect(store.profile).toEqual(provider);
  expect(store.isAccepting).toBe(true);
  expect(store.workingHours).toEqual([]);
  expect(store.isLoading).toBe(false);
});

test('a failed first load keeps no profile and shows the error', async () => {
  getProviderMock.mockRejectedValue(new ApiError(500, 'INTERNAL', 'Something went wrong.'));
  const store = new AvailabilityStore();

  await store.load();

  expect(store.profile).toBeNull();
  expect(store.error).not.toBeNull();
});

test('saved hours replace the loaded ones, and a load sent before the save is dropped', async () => {
  const pending = deferred<ProviderDetailsResponse>();
  getProviderMock.mockReturnValue(pending.promise);
  const store = new AvailabilityStore();
  const saved = [{ weekday: 1, startTime: '09:00', endTime: '17:00' }];

  const load = store.load();
  store.setWorkingHours(saved);
  pending.resolve({ provider });
  await load;

  expect(store.workingHours).toEqual(saved);
  expect(store.isLoading).toBe(false);
});

test("pausing shows the server's answer, not the value sent", async () => {
  const store = new AvailabilityStore();
  await store.load();
  updateOwnProviderMock.mockResolvedValue({ provider: { ...provider, isAccepting: true } });

  await store.setAccepting(false);

  expect(updateOwnProviderMock).toHaveBeenCalledWith({ isAccepting: false });
  expect(store.isAccepting).toBe(true);
  expect(store.profile?.isAccepting).toBe(true);
  expect(store.isSaving).toBe(false);
});

test("a save replaces the profile with the server's answer", async () => {
  const store = new AvailabilityStore();
  await store.load();
  const answered = { ...provider, isAccepting: false, bio: 'Licensed electrician.' };
  updateOwnProviderMock.mockResolvedValue({ provider: answered });

  await store.setAccepting(false);

  expect(store.profile).toEqual(answered);
});

test('a failed save keeps the old value, shows the error, and is not retried', async () => {
  const store = new AvailabilityStore();
  await store.load();
  updateOwnProviderMock.mockRejectedValue(
    new ApiError(500, 'INTERNAL', 'Something went wrong. Please try again.'),
  );

  await store.setAccepting(false);

  expect(store.isAccepting).toBe(true);
  expect(store.saveError).toBe('Something went wrong. Please try again.');
  expect(updateOwnProviderMock).toHaveBeenCalledTimes(1);
});

test('a second tap while saving sends nothing', async () => {
  const store = new AvailabilityStore();
  updateOwnProviderMock.mockReturnValue(deferred<ProviderDetailsResponse>().promise);

  void store.setAccepting(false);
  await store.setAccepting(true);

  expect(updateOwnProviderMock).toHaveBeenCalledTimes(1);
  expect(store.isSaving).toBe(true);
});

test("a saved district is the server's answer, and setArea reports success", async () => {
  const store = new AvailabilityStore();
  await store.load();
  updateOwnProviderMock.mockResolvedValue({ provider: { ...provider, area: 'Metn' } });

  const saved = await store.setArea('Metn');

  expect(saved).toBe(true);
  expect(updateOwnProviderMock).toHaveBeenCalledWith({ area: 'Metn' });
  expect(store.profile?.area).toBe('Metn');
});

// docs/decisions.md, "A form that leaves on success stays submitting".
test('a saved district stays saving until the list opens again', async () => {
  const store = new AvailabilityStore();
  updateOwnProviderMock.mockResolvedValue({ provider: { ...provider, area: 'Metn' } });

  await store.setArea('Metn');

  expect(store.isSavingArea).toBe(true);
  store.openArea();
  expect(store.isSavingArea).toBe(false);
});

test('the list opened while a district save waits stays saving', async () => {
  const store = new AvailabilityStore();
  const answer = deferred<ProviderDetailsResponse>();
  updateOwnProviderMock.mockReturnValue(answer.promise);
  const saving = store.setArea('Metn');

  store.openArea();

  expect(store.isSavingArea).toBe(true);
  answer.resolve({ provider: { ...provider, area: 'Metn' } });
  await saving;
});

test('the district does not change until the server answers', async () => {
  const store = new AvailabilityStore();
  await store.load();
  const answer = deferred<ProviderDetailsResponse>();
  updateOwnProviderMock.mockReturnValue(answer.promise);

  const saving = store.setArea('Metn');

  expect(store.profile?.area).toBe('Beirut');
  expect(store.isSavingArea).toBe(true);
  answer.resolve({ provider: { ...provider, area: 'Metn' } });
  await saving;
  expect(store.profile?.area).toBe('Metn');
});

test('a failed district save keeps the old one, shows the error, and is not retried', async () => {
  const store = new AvailabilityStore();
  await store.load();
  updateOwnProviderMock.mockRejectedValue(new ApiError(400, 'VALIDATION', 'Not a district.'));

  const saved = await store.setArea('Nowhere');

  expect(saved).toBe(false);
  expect(store.profile?.area).toBe('Beirut');
  expect(store.areaError).toBe('Not a district.');
  expect(store.saveError).toBeNull();
  expect(updateOwnProviderMock).toHaveBeenCalledTimes(1);
  expect(store.isSavingArea).toBe(false);

  store.openArea();
  expect(store.areaError).toBeNull();
});

test('a second district tap while saving sends nothing', async () => {
  const store = new AvailabilityStore();
  updateOwnProviderMock.mockReturnValue(deferred<ProviderDetailsResponse>().promise);

  void store.setArea('Metn');
  const second = await store.setArea('Beirut');

  expect(second).toBe(false);
  expect(updateOwnProviderMock).toHaveBeenCalledTimes(1);
});

test('a load sent before a district save cannot overwrite it', async () => {
  const pending = deferred<ProviderDetailsResponse>();
  getProviderMock.mockReturnValue(pending.promise);
  updateOwnProviderMock.mockResolvedValue({ provider: { ...provider, area: 'Metn' } });
  const store = new AvailabilityStore();

  const load = store.load();
  await store.setArea('Metn');
  pending.resolve({ provider });
  await load;

  expect(store.profile?.area).toBe('Metn');
  expect(store.isLoading).toBe(false);
});

test('sign-out while saving a district drops the answer', async () => {
  const answer = deferred<ProviderDetailsResponse>();
  updateOwnProviderMock.mockReturnValue(answer.promise);
  const saving = availabilityStore.setArea('Metn');

  signOut();
  answer.resolve({ provider: { ...provider, area: 'Metn' } });

  await expect(saving).resolves.toBe(false);
  expect(availabilityStore.profile).toBeNull();
  expect(availabilityStore.isSavingArea).toBe(false);
});

const hours = [{ weekday: 1, startTime: '09:00', endTime: '17:00' }];

test('before the first load, nothing blocks booking and no hours are missing', () => {
  const store = new AvailabilityStore();

  expect(store.bookingBlock).toBeNull();
  expect(store.hoursMissing).toBe(false);
});

test('taking jobs, with a district and hours, nothing blocks booking', async () => {
  getProviderMock.mockResolvedValue({ provider: { ...provider, availability: hours } });
  const store = new AvailabilityStore();

  await store.load();

  expect(store.hoursMissing).toBe(false);
  expect(store.bookingBlock).toBeNull();
});

test('no working hours is a missing setup step', async () => {
  const store = new AvailabilityStore();

  await store.load();

  expect(store.hoursMissing).toBe(true);
  expect(store.bookingBlock).toBe('setup');
});

test('no district is a missing setup step', async () => {
  getProviderMock.mockResolvedValue({
    provider: { ...provider, area: null, availability: hours },
  });
  const store = new AvailabilityStore();

  await store.load();

  expect(store.bookingBlock).toBe('setup');
});

test('paused wins over a missing setup step', async () => {
  getProviderMock.mockResolvedValue({ provider: { ...provider, area: null, isAccepting: false } });
  const store = new AvailabilityStore();

  await store.load();

  expect(store.bookingBlock).toBe('paused');
});

test('saved hours clear the setup block', async () => {
  const store = new AvailabilityStore();
  await store.load();

  store.setWorkingHours(hours);

  expect(store.hoursMissing).toBe(false);
  expect(store.bookingBlock).toBeNull();
});

test('signed out, nothing is fetched', async () => {
  authStore.user = null;
  const store = new AvailabilityStore();

  await store.load();

  expect(getProviderMock).not.toHaveBeenCalled();
  expect(store.isAccepting).toBeNull();
});

test('sign-out while saving drops the answer', async () => {
  const answer = deferred<ProviderDetailsResponse>();
  updateOwnProviderMock.mockReturnValue(answer.promise);
  const saving = availabilityStore.setAccepting(false);

  signOut();
  answer.resolve({ provider: { ...provider, isAccepting: false } });
  await saving;

  expect(availabilityStore.isAccepting).toBeNull();
  expect(availabilityStore.isSaving).toBe(false);
});

test('sign-out clears the profile', async () => {
  await availabilityStore.load();
  expect(availabilityStore.profile).not.toBeNull();

  signOut();

  expect(availabilityStore.profile).toBeNull();
});
