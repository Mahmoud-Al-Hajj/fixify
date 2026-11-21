import { beforeEach, expect, jest, test } from '@jest/globals';
import { when } from 'mobx';

import { login, register, type AuthResponse } from '@/api/auth';
import { getCurrentUser, type User } from '@/api/users';
import { ApiError, SESSION_EXPIRED_MESSAGE, setUnauthorizedHandler } from '@/lib/apiClient';
import { clearToken, getToken, setToken } from '@/lib/secureStorage';

import { AuthStore } from './AuthStore';

jest.mock('@/api/users', () => ({ getCurrentUser: jest.fn() }));
jest.mock('@/api/auth', () => ({ register: jest.fn(), login: jest.fn() }));
jest.mock('@/lib/secureStorage', () => ({
  getToken: jest.fn(),
  setToken: jest.fn(),
  clearToken: jest.fn(),
}));
// The real client, except that the store's 401 handler is captured so a test
// can fire it the way apiRequest does.
jest.mock('@/lib/apiClient', () => ({
  ...jest.requireActual<typeof import('@/lib/apiClient')>('@/lib/apiClient'),
  setUnauthorizedHandler: jest.fn(),
}));

const getCurrentUserMock = jest.mocked(getCurrentUser);
const getTokenMock = jest.mocked(getToken);
const clearTokenMock = jest.mocked(clearToken);
const setTokenMock = jest.mocked(setToken);
const loginMock = jest.mocked(login);
const registerMock = jest.mocked(register);

const customer: User = {
  id: 'u1',
  fullName: 'Dana Customer',
  email: 'dana@example.com',
  phone: '70123456',
  avatarUrl: null,
  isProvider: false,
};

const networkError = new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.');
const badCredentials = new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
const credentials = { email: 'dana@example.com', password: 'secret123' };
const signedIn: AuthResponse = { token: 'token-456', user: customer };

// What apiRequest does on a 401 from an authenticated call: run the handler
// the store registered, then reject.
function fireUnauthorized(): void {
  const calls = jest.mocked(setUnauthorizedHandler).mock.calls;
  calls[calls.length - 1][0]();
}

async function restoredStore(): Promise<AuthStore> {
  const store = new AuthStore();
  await when(() => !store.isRestoring);
  return store;
}

async function signedInStore(): Promise<AuthStore> {
  getTokenMock.mockResolvedValue('token-123');
  getCurrentUserMock.mockResolvedValue({ user: customer });
  return restoredStore();
}

beforeEach(() => {
  jest.resetAllMocks();
  getTokenMock.mockResolvedValue(null);
  clearTokenMock.mockResolvedValue();
});

test('with no stored token, restore signs out without calling the server', async () => {
  const store = await restoredStore();

  expect(getCurrentUserMock).not.toHaveBeenCalled();
  expect(store.user).toBeNull();
  expect(store.isSignedOut).toBe(true);
});

test('with a valid stored token, restore signs the user back in', async () => {
  const store = await signedInStore();

  expect(store.user).toEqual(customer);
  expect(store.isCustomer).toBe(true);
  expect(store.isProvider).toBe(false);
  expect(store.isSignedOut).toBe(false);
});

test('a network failure during restore keeps the token and reports restoreError', async () => {
  getTokenMock.mockResolvedValue('token-123');
  getCurrentUserMock.mockRejectedValue(networkError);

  const store = await restoredStore();

  expect(store.restoreError).toBe(networkError.message);
  expect(store.isSignedOut).toBe(false);
  expect(clearTokenMock).not.toHaveBeenCalled();
});

test('a 401 during restore clears the stored token with the session-expired notice', async () => {
  getTokenMock.mockResolvedValue('token-123');
  getCurrentUserMock.mockImplementation(() => {
    fireUnauthorized();
    return Promise.reject(new ApiError(401, 'UNAUTHORIZED', SESSION_EXPIRED_MESSAGE));
  });

  const store = await restoredStore();

  expect(clearTokenMock).toHaveBeenCalledTimes(1);
  expect(store.user).toBeNull();
  expect(store.restoreError).toBeNull();
  expect(store.signedOutNotice).toBe(SESSION_EXPIRED_MESSAGE);
  expect(store.isSignedOut).toBe(true);
});

test('retryRestore keeps restoreError until the retry settles', async () => {
  getTokenMock.mockResolvedValue('token-123');
  getCurrentUserMock.mockRejectedValue(networkError);
  const store = await restoredStore();
  let resolveUser: (value: { user: User }) => void = () => {};
  getCurrentUserMock.mockReturnValue(
    new Promise((resolve) => {
      resolveUser = resolve;
    }),
  );

  store.retryRestore();

  expect(store.isRestoring).toBe(true);
  expect(store.restoreError).toBe(networkError.message);
  resolveUser({ user: customer });
  await when(() => !store.isRestoring);
  expect(store.restoreError).toBeNull();
  expect(store.user).toEqual(customer);
});

test('setUser replaces the signed-in user', async () => {
  const store = await signedInStore();
  const renamed = { ...customer, fullName: 'Dana K' };

  store.setUser(renamed);

  expect(store.user).toEqual(renamed);
});

test('a refresh sent before a save does not bring the old user back', async () => {
  const store = await signedInStore();
  const renamed = { ...customer, fullName: 'Dana K' };
  let resolveUser: (value: { user: User }) => void = () => {};
  getCurrentUserMock.mockReturnValue(
    new Promise((resolve) => {
      resolveUser = resolve;
    }),
  );

  const refreshed = store.refreshUser();
  store.setUser(renamed);
  resolveUser({ user: customer });
  await refreshed;

  expect(store.user).toEqual(renamed);
  expect(store.isRefreshing).toBe(false);
});

test('logout signs out without a notice', async () => {
  const store = await signedInStore();

  await store.logout();

  expect(clearTokenMock).toHaveBeenCalledTimes(1);
  expect(store.user).toBeNull();
  expect(store.signedOutNotice).toBeNull();
  expect(store.isSignedOut).toBe(true);
});

test('a 401 while signed in signs out with the session-expired notice', async () => {
  const store = await signedInStore();

  fireUnauthorized();

  expect(clearTokenMock).toHaveBeenCalledTimes(1);
  expect(store.user).toBeNull();
  expect(store.signedOutNotice).toBe(SESSION_EXPIRED_MESSAGE);
});

test('logout runs every sign-out listener', async () => {
  const store = await signedInStore();
  const first = jest.fn();
  const second = jest.fn();
  store.onSignOut(first);
  store.onSignOut(second);

  await store.logout();

  expect(first).toHaveBeenCalledTimes(1);
  expect(second).toHaveBeenCalledTimes(1);
});

test('a 401 while signed in runs the sign-out listeners', async () => {
  const store = await signedInStore();
  const listener = jest.fn();
  store.onSignOut(listener);

  fireUnauthorized();

  expect(listener).toHaveBeenCalledTimes(1);
});

test('a 401 after a deliberate logout leaves the clean sign-out alone', async () => {
  const store = await signedInStore();
  await store.logout();

  fireUnauthorized();

  expect(clearTokenMock).toHaveBeenCalledTimes(1);
  expect(store.signedOutNotice).toBeNull();
});

test('a 401 with nobody signed in does nothing', async () => {
  const store = await restoredStore();

  fireUnauthorized();

  expect(clearTokenMock).not.toHaveBeenCalled();
  expect(store.signedOutNotice).toBeNull();
});

test('login saves the token, signs in and clears an earlier notice', async () => {
  const store = await signedInStore();
  fireUnauthorized();
  setTokenMock.mockResolvedValue();
  loginMock.mockResolvedValue(signedIn);

  const loggingIn = store.login(credentials);

  expect(store.isLoading).toBe(true);
  expect(store.signedOutNotice).toBeNull();
  await loggingIn;
  expect(loginMock).toHaveBeenCalledWith(credentials);
  expect(setTokenMock).toHaveBeenCalledWith('token-456');
  expect(store.user).toEqual(customer);
  expect(store.isLoading).toBe(false);
  expect(store.error).toBeNull();
});

test('a failed login shows its message and signs nobody in', async () => {
  const store = await restoredStore();
  loginMock.mockRejectedValue(badCredentials);

  await store.login(credentials);

  expect(store.error).toBe(badCredentials.message);
  expect(setTokenMock).not.toHaveBeenCalled();
  expect(store.user).toBeNull();
  expect(store.isLoading).toBe(false);
});

test('a token that cannot be saved leaves the user signed out', async () => {
  const store = await restoredStore();
  loginMock.mockResolvedValue(signedIn);
  setTokenMock.mockRejectedValue(new Error('keystore unavailable'));

  await store.login(credentials);

  expect(store.user).toBeNull();
  expect(store.error).not.toBeNull();
});

test('register sends the body as given and signs in a provider', async () => {
  const store = await restoredStore();
  const provider = { ...customer, isProvider: true };
  const body = {
    fullName: 'Dana Customer',
    ...credentials,
    phone: '70123456',
    becomeProvider: { categoryIds: [1, 3] },
  };
  setTokenMock.mockResolvedValue();
  registerMock.mockResolvedValue({ token: 'token-789', user: provider });

  await store.register(body);

  expect(registerMock).toHaveBeenCalledWith(body);
  expect(store.isProvider).toBe(true);
});

test('logout still signs out when the token cannot be cleared, with a notice', async () => {
  const store = await signedInStore();
  const listener = jest.fn();
  store.onSignOut(listener);
  clearTokenMock.mockRejectedValue(new Error('keystore unavailable'));

  await store.logout();

  expect(store.user).toBeNull();
  expect(listener).toHaveBeenCalledTimes(1);
  expect(store.signedOutNotice).toMatch(/Could not fully sign out/);
});

test('a failed refresh keeps the user and shows the error until cleared', async () => {
  const store = await signedInStore();
  getCurrentUserMock.mockRejectedValue(networkError);

  await store.refreshUser();

  expect(store.user).toEqual(customer);
  expect(store.error).toBe(networkError.message);
  store.clearError();
  expect(store.error).toBeNull();
});

test('a 401 on refresh signs out with the notice and no error', async () => {
  const store = await signedInStore();
  getCurrentUserMock.mockImplementation(() => {
    fireUnauthorized();
    return Promise.reject(new ApiError(401, 'UNAUTHORIZED', SESSION_EXPIRED_MESSAGE));
  });

  await store.refreshUser();

  expect(store.user).toBeNull();
  expect(store.error).toBeNull();
  expect(store.signedOutNotice).toBe(SESSION_EXPIRED_MESSAGE);
});
