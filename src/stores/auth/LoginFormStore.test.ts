import { beforeEach, expect, jest, test } from '@jest/globals';

import { authStore } from '@/stores/auth/AuthStore';

import { LoginFormStore } from './LoginFormStore';

jest.mock('@/stores/auth/AuthStore', () => ({
  authStore: { login: jest.fn(), isAuthenticated: false },
}));

const loginMock = jest.mocked(authStore.login);

// What AuthStore.login leaves behind: signed in or not.
function loginSignsIn(signsIn: boolean): void {
  loginMock.mockImplementation(() => {
    Object.assign(authStore, { isAuthenticated: signsIn });
    return Promise.resolve();
  });
}

function filled(email: string, password: string): LoginFormStore {
  const store = new LoginFormStore();
  store.setEmail(email);
  store.setPassword(password);
  return store;
}

beforeEach(() => {
  jest.resetAllMocks();
  Object.assign(authStore, { isAuthenticated: false });
});

test('no error shows before the first submit', () => {
  const store = new LoginFormStore();

  expect(store.isValid).toBe(false);
  expect(store.emailError).toBeUndefined();
  expect(store.passwordError).toBeUndefined();
});

test('submitting empty fields shows both errors and sends nothing', async () => {
  const store = new LoginFormStore();

  await store.submit();

  expect(store.emailError).toBe('Email is required');
  expect(store.passwordError).toBe('Password is required');
  expect(loginMock).not.toHaveBeenCalled();
});

test('a malformed email is caught before sending', async () => {
  const store = filled('dana@example', 'secret123');

  await store.submit();

  expect(store.emailError).toBe('Enter a valid email address');
  expect(loginMock).not.toHaveBeenCalled();
});

test('submit trims the email and sends the password as typed', async () => {
  loginSignsIn(true);
  const store = filled('  dana@example.com ', ' secret123 ');

  await store.submit();

  expect(loginMock).toHaveBeenCalledWith({ email: 'dana@example.com', password: ' secret123 ' });
});

test('a successful login clears the form', async () => {
  loginSignsIn(true);
  const store = filled('dana@example.com', 'secret123');

  await store.submit();

  expect(store.email).toBe('');
  expect(store.password).toBe('');
  expect(store.emailError).toBeUndefined();
});

test('a failed login keeps what was typed', async () => {
  loginSignsIn(false);
  const store = filled('dana@example.com', 'wrong-password');

  await store.submit();

  expect(store.email).toBe('dana@example.com');
  expect(store.password).toBe('wrong-password');
});

test('clearPassword empties the password and its error, keeping the email', async () => {
  const store = filled('dana@example', '');
  await store.submit();

  store.clearPassword();

  expect(store.password).toBe('');
  expect(store.passwordError).toBeUndefined();
  expect(store.email).toBe('dana@example');
  expect(store.emailError).toBe('Enter a valid email address');
});
