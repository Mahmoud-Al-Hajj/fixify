import { beforeEach, expect, jest, test } from '@jest/globals';

import { updateCurrentUser, type CurrentUserResponse, type User } from '@/api/users';
import { ApiError, SESSION_EXPIRED_MESSAGE } from '@/lib/apiClient';
import { authStore } from '@/stores/auth/AuthStore';

import { ProfileFormStore, profileFormStore } from './ProfileFormStore';

jest.mock('@/api/users', () => ({ updateCurrentUser: jest.fn() }));
jest.mock('@/stores/auth/AuthStore', () => ({
  authStore: { onSignOut: jest.fn(), setUser: jest.fn(), user: null },
}));

const updateMock = jest.mocked(updateCurrentUser);
const setUserMock = jest.mocked(authStore.setUser);

// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const user: User = {
  id: 'u1',
  fullName: 'Rana Khoury',
  email: 'rana@example.com',
  phone: '+961 3 100 001',
  avatarUrl: null,
  isProvider: false,
};

function opened(): ProfileFormStore {
  const store = new ProfileFormStore();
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
  authStore.user = user;
  updateMock.mockResolvedValue({ user });
});

test('the form opens on the stored name and phone', () => {
  const store = opened();

  expect(store.fullName).toBe(user.fullName);
  expect(store.phone).toBe(user.phone);
});

test('opening again drops edits, shown problems and the last failure', async () => {
  const store = opened();
  store.setFullName(' ');
  await store.submit();
  expect(store.fullNameError).toBe('Full name is required');

  store.open();

  expect(store.fullName).toBe(user.fullName);
  expect(store.fullNameError).toBeUndefined();
  expect(store.error).toBeNull();
});

test('problems stay hidden until the first Save, and nothing invalid is sent', async () => {
  const store = opened();
  store.setFullName('');
  store.setPhone('');
  expect(store.fullNameError).toBeUndefined();
  expect(store.phoneError).toBeUndefined();

  const ok = await store.submit();

  expect(ok).toBe(false);
  expect(store.fullNameError).toBe('Full name is required');
  expect(store.phoneError).toBe('Phone number is required');
  expect(updateMock).not.toHaveBeenCalled();
});

test('the name is held to the server limit', async () => {
  const store = opened();
  store.setFullName('a'.repeat(121));
  await store.submit();
  expect(store.fullNameError).toBe('Full name must be 120 characters or fewer');

  store.setFullName('a'.repeat(120));

  expect(store.fullNameError).toBeUndefined();
});

test.each([
  ['12345', 'Enter a valid phone number'],
  ['70abc123', 'Enter a valid phone number'],
  ['1'.repeat(31), 'Enter a valid phone number'],
  ['123456', undefined],
  ['+961 (3) 100-001', undefined],
])('the phone %s', async (phone, expected) => {
  const store = opened();
  store.setPhone(phone);

  await store.submit();

  expect(store.phoneError).toBe(expected);
});

test('only a changed name is sent, trimmed, and the answer becomes the user', async () => {
  const renamed = { ...user, fullName: 'Rana K' };
  updateMock.mockResolvedValue({ user: renamed });
  const store = opened();
  store.setFullName('  Rana K ');

  const ok = await store.submit();

  expect(ok).toBe(true);
  expect(updateMock).toHaveBeenCalledWith({ fullName: 'Rana K' });
  expect(setUserMock).toHaveBeenCalledWith(renamed);
  // The screen leaves still disabled; re-enabling it as it pops crashed Fabric.
  expect(store.isSubmitting).toBe(true);
});

test('the next visit after a stored save opens editable', async () => {
  const store = opened();
  store.setFullName('Rana K');
  await store.submit();

  store.open();

  expect(store.isSubmitting).toBe(false);
});

test('a visit opened while a save is still waiting stays blocked', async () => {
  const pending = deferred<CurrentUserResponse>();
  updateMock.mockReturnValue(pending.promise);
  const store = opened();
  store.setFullName('Rana K');
  const first = store.submit();

  store.open();
  store.setFullName('Rana Kh');
  const second = await store.submit();

  expect(store.isSubmitting).toBe(true);
  expect(second).toBe(false);
  expect(updateMock).toHaveBeenCalledTimes(1);
  pending.resolve({ user });
  expect(await first).toBe(true);
});

test('only a changed phone is sent', async () => {
  const store = opened();
  store.setPhone('70123456');

  await store.submit();

  expect(updateMock).toHaveBeenCalledWith({ phone: '70123456' });
});

test('both fields go when both changed', async () => {
  const store = opened();
  store.setFullName('Rana K');
  store.setPhone('70123456');

  await store.submit();

  expect(updateMock).toHaveBeenCalledWith({ fullName: 'Rana K', phone: '70123456' });
});

test('with nothing changed nothing is sent and the save counts as done', async () => {
  const store = opened();
  store.setFullName(` ${user.fullName} `);

  const ok = await store.submit();

  expect(ok).toBe(true);
  expect(updateMock).not.toHaveBeenCalled();
  expect(setUserMock).not.toHaveBeenCalled();
});

test('a second Save while one is running sends nothing', async () => {
  const pending = deferred<CurrentUserResponse>();
  updateMock.mockReturnValue(pending.promise);
  const store = opened();
  store.setFullName('Rana K');

  const first = store.submit();
  const second = await store.submit();

  expect(store.isSubmitting).toBe(true);
  expect(second).toBe(false);
  expect(updateMock).toHaveBeenCalledTimes(1);
  pending.resolve({ user });
  expect(await first).toBe(true);
});

test('a refused save is shown, keeps the edit and is not retried', async () => {
  const refused = new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.');
  updateMock.mockRejectedValue(refused);
  const store = opened();
  store.setFullName('Rana K');

  const ok = await store.submit();

  expect(ok).toBe(false);
  expect(store.error).toBe(refused.message);
  expect(store.fullName).toBe('Rana K');
  expect(store.isSubmitting).toBe(false);
  expect(setUserMock).not.toHaveBeenCalled();
  expect(updateMock).toHaveBeenCalledTimes(1);
});

test('a 401 signs out and the form stays clear', async () => {
  updateMock.mockImplementation(() => {
    signOut();
    return Promise.reject(new ApiError(401, 'UNAUTHORIZED', SESSION_EXPIRED_MESSAGE));
  });
  profileFormStore.open();
  profileFormStore.setFullName('Rana K');

  const ok = await profileFormStore.submit();

  expect(ok).toBe(false);
  expect(profileFormStore.error).toBeNull();
  expect(profileFormStore.fullName).toBe('');
  expect(profileFormStore.isSubmitting).toBe(false);
});

test('an answer arriving after sign-out is dropped', async () => {
  const pending = deferred<CurrentUserResponse>();
  updateMock.mockReturnValue(pending.promise);
  profileFormStore.open();
  profileFormStore.setFullName('Rana K');
  const submitted = profileFormStore.submit();

  signOut();
  pending.resolve({ user });

  expect(await submitted).toBe(false);
  expect(setUserMock).not.toHaveBeenCalled();
});
