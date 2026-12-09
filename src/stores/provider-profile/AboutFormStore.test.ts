import { beforeEach, expect, jest, test } from '@jest/globals';

import { updateOwnProvider, type ProviderDetails } from '@/api/providers';
import { ApiError, SESSION_EXPIRED_MESSAGE } from '@/lib/apiClient';
import { authStore } from '@/stores/auth/AuthStore';
import { availabilityStore } from '@/stores/provider-profile/AvailabilityStore';

import { AboutFormStore, aboutFormStore } from './AboutFormStore';

jest.mock('@/api/providers', () => ({ updateOwnProvider: jest.fn() }));
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));
jest.mock('@/stores/provider-profile/AvailabilityStore', () => ({
  availabilityStore: { profile: null, setProfile: jest.fn() },
}));

const updateMock = jest.mocked(updateOwnProvider);
const setProfileMock = jest.mocked(availabilityStore.setProfile);

// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

function profile(bio: string | null): ProviderDetails {
  return { bio } as ProviderDetails;
}

function opened(): AboutFormStore {
  const store = new AboutFormStore();
  store.open();
  return store;
}

beforeEach(() => {
  jest.resetAllMocks();
  availabilityStore.profile = profile('Licensed electrician.');
  updateMock.mockResolvedValue({ provider: profile('Plumber.') });
});

test('the form opens on the stored bio, or empty without one', () => {
  expect(opened().bio).toBe('Licensed electrician.');

  availabilityStore.profile = profile(null);

  expect(opened().bio).toBe('');
});

test('a changed bio is sent trimmed and the answer becomes the profile', async () => {
  const store = opened();
  store.setBio('  Plumber. ');

  const ok = await store.submit();

  expect(ok).toBe(true);
  expect(updateMock).toHaveBeenCalledWith({ bio: 'Plumber.' });
  expect(setProfileMock).toHaveBeenCalledWith(profile('Plumber.'));
  expect(store.isSubmitting).toBe(true);
});

test('saved empty, the bio is cleared with null', async () => {
  const store = opened();
  store.setBio('   ');

  await store.submit();

  expect(updateMock).toHaveBeenCalledWith({ bio: null });
});

test('with nothing changed nothing is sent and the save counts as done', async () => {
  const store = opened();
  store.setBio(' Licensed electrician. ');

  expect(await store.submit()).toBe(true);
  expect(updateMock).not.toHaveBeenCalled();
});

test('over the limit is shown from Save and not sent', async () => {
  const store = opened();
  store.setBio('a'.repeat(1001));
  expect(store.bioError).toBeUndefined();

  expect(await store.submit()).toBe(false);
  expect(store.bioError).toBe('Keep it to 1000 characters or fewer');
  expect(updateMock).not.toHaveBeenCalled();

  store.setBio('a'.repeat(1000));
  expect(store.bioError).toBeUndefined();
});

test('a refused save is shown, keeps the edit and is not retried', async () => {
  const refused = new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.');
  updateMock.mockRejectedValue(refused);
  const store = opened();
  store.setBio('Plumber.');

  expect(await store.submit()).toBe(false);
  expect(store.error).toBe(refused.message);
  expect(store.bio).toBe('Plumber.');
  expect(store.isSubmitting).toBe(false);
  expect(setProfileMock).not.toHaveBeenCalled();
  expect(updateMock).toHaveBeenCalledTimes(1);
});

test('a 401 signs out and the form stays clear', async () => {
  updateMock.mockImplementation(() => {
    signOut();
    return Promise.reject(new ApiError(401, 'UNAUTHORIZED', SESSION_EXPIRED_MESSAGE));
  });
  aboutFormStore.open();
  aboutFormStore.setBio('Plumber.');

  expect(await aboutFormStore.submit()).toBe(false);
  expect(aboutFormStore.error).toBeNull();
  expect(aboutFormStore.bio).toBe('');
  expect(aboutFormStore.isSubmitting).toBe(false);
});
