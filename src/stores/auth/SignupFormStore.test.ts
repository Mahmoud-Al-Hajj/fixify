import { beforeEach, expect, jest, test } from '@jest/globals';

import { authStore } from '@/stores/auth/AuthStore';
import { onboardingStore, type UserRole } from '@/stores/auth/OnboardingStore';

import { SignupFormStore } from './SignupFormStore';

jest.mock('@/stores/auth/AuthStore', () => ({
  authStore: { register: jest.fn(), isAuthenticated: false },
}));
jest.mock('@/stores/auth/OnboardingStore', () => ({
  onboardingStore: { role: null, selectRole: jest.fn() },
}));

const registerMock = jest.mocked(authStore.register);
const selectRoleMock = jest.mocked(onboardingStore.selectRole);

const details = {
  fullName: 'Dana Customer',
  email: 'dana@example.com',
  phone: '70123456',
  password: 'secret123',
};

function signingUpAs(role: UserRole | null): void {
  Object.assign(onboardingStore, { role });
}

// What AuthStore.register leaves behind: signed in or not.
function registerSignsIn(signsIn: boolean): void {
  registerMock.mockImplementation(() => {
    Object.assign(authStore, { isAuthenticated: signsIn });
    return Promise.resolve();
  });
}

// The details as typed, with stray spaces the store must trim.
function filled(): SignupFormStore {
  const store = new SignupFormStore();
  store.setFullName(` ${details.fullName} `);
  store.setEmail(` ${details.email} `);
  store.setPhone(` ${details.phone} `);
  store.setPassword(details.password);
  store.setConfirmPassword(details.password);
  return store;
}

beforeEach(() => {
  jest.resetAllMocks();
  Object.assign(authStore, { isAuthenticated: false });
  signingUpAs(null);
});

test('with no role chosen, the account is a customer one', () => {
  const store = new SignupFormStore();

  expect(store.accountType).toBe('customer');
  expect(store.needsTradesStep).toBe(false);
});

test('switching the account type picks the other role', () => {
  const store = new SignupFormStore();

  store.switchAccountType();

  expect(selectRoleMock).toHaveBeenCalledWith('provider');
});

test.each([
  ['', 'Password is required'],
  ['a'.repeat(7), 'Password must be at least 8 characters'],
  ['a'.repeat(8), undefined],
  ['a'.repeat(72), undefined],
  ['a'.repeat(73), 'Password must be 72 characters or fewer'],
])('password %p: %p', (password, problem) => {
  const store = new SignupFormStore();

  store.setPassword(password);

  expect(store.problems.password).toBe(problem);
});

test('a confirmation that differs is caught', () => {
  const store = filled();

  store.setConfirmPassword('secret124');

  expect(store.problems.confirmPassword).toBe('Passwords do not match');
});

test('errors stay hidden until a submit touches every field', async () => {
  const store = new SignupFormStore();

  expect(store.fullNameError).toBeUndefined();
  expect(await store.submitDetails()).toBe(false);
  expect(store.fullNameError).toBe('Full name is required');
  expect(store.emailError).toBe('Email is required');
  expect(store.phoneError).toBe('Phone number is required');
  expect(store.passwordError).toBe('Password is required');
  expect(store.confirmPasswordError).toBe('Please confirm your password');
  expect(registerMock).not.toHaveBeenCalled();
});

test('a customer is registered from the details, trimmed, and the form clears', async () => {
  registerSignsIn(true);
  const store = filled();

  expect(await store.submitDetails()).toBe(false);

  expect(registerMock).toHaveBeenCalledWith(details);
  expect(store.fullName).toBe('');
  expect(store.password).toBe('');
});

test('a failed registration keeps what was typed', async () => {
  registerSignsIn(false);
  const store = filled();

  await store.submitDetails();

  expect(store.email).toBe(` ${details.email} `);
  expect(store.password).toBe(details.password);
});

test('a provider moves on to the trades step without registering', async () => {
  signingUpAs('provider');
  const store = filled();

  expect(await store.submitDetails()).toBe(true);

  expect(registerMock).not.toHaveBeenCalled();
});

test('coming back from the trades step keeps the passwords once', async () => {
  signingUpAs('provider');
  const store = filled();
  await store.submitDetails();

  store.clearPasswords();
  expect(store.password).toBe(details.password);
  expect(store.confirmPassword).toBe(details.password);

  store.clearPasswords();
  expect(store.password).toBe('');
  expect(store.confirmPassword).toBe('');
});

test('toggleCategory adds and removes a trade', () => {
  const store = new SignupFormStore();

  store.toggleCategory(1);
  store.toggleCategory(3);
  store.toggleCategory(1);

  expect(store.selectedCategoryIds).toEqual([3]);
  expect(store.isCategorySelected(1)).toBe(false);
});

test('submitting no trade shows the trade error and registers nothing', async () => {
  signingUpAs('provider');
  const store = filled();
  await store.submitDetails();

  await store.submitTrades();

  expect(store.categoryError).toBe('Choose at least one trade');
  expect(registerMock).not.toHaveBeenCalled();
});

test('a provider is registered with the chosen trades, and the form clears', async () => {
  signingUpAs('provider');
  registerSignsIn(true);
  const store = filled();
  await store.submitDetails();
  store.toggleCategory(2);
  store.toggleCategory(5);

  await store.submitTrades();

  expect(registerMock).toHaveBeenCalledWith({
    ...details,
    becomeProvider: { categoryIds: [2, 5] },
  });
  expect(store.selectedCategoryIds).toEqual([]);
  expect(store.categoryError).toBeUndefined();
});
