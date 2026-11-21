import { beforeEach, expect, jest, test } from '@jest/globals';
import { when } from 'mobx';

import { getItem, setItem } from '@/lib/storage';

import { OnboardingStore } from './OnboardingStore';

jest.mock('@/lib/storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));

const getItemMock = jest.mocked(getItem);
const setItemMock = jest.mocked(setItem);

function stored(values: Record<string, string>): void {
  getItemMock.mockImplementation((key) => Promise.resolve(values[key] ?? null));
}

async function hydratedStore(): Promise<OnboardingStore> {
  const store = new OnboardingStore();
  await when(() => store.isHydrated);
  return store;
}

// Lets a rejected background write reach its catch before the test ends.
function settle(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

beforeEach(() => {
  jest.resetAllMocks();
  stored({});
  setItemMock.mockResolvedValue();
});

test('the stored role and finished onboarding are read on start', async () => {
  stored({ 'onboarding.role': 'provider', 'onboarding.hasCompletedOnboarding': 'true' });

  const store = await hydratedStore();

  expect(store.role).toBe('provider');
  expect(store.hasCompletedOnboarding).toBe(true);
});

test('with nothing stored, there is no role and onboarding shows', async () => {
  const store = await hydratedStore();

  expect(store.role).toBeNull();
  expect(store.hasCompletedOnboarding).toBe(false);
});

test('a stored role the app does not know reads as none', async () => {
  stored({ 'onboarding.role': 'admin' });

  const store = await hydratedStore();

  expect(store.role).toBeNull();
});

test('unreadable storage falls back to showing onboarding instead of hanging', async () => {
  getItemMock.mockRejectedValue(new Error('storage unavailable'));

  const store = await hydratedStore();

  expect(store.role).toBeNull();
  expect(store.hasCompletedOnboarding).toBe(false);
});

test('selectRole sets the role and stores it', async () => {
  const store = await hydratedStore();

  store.selectRole('customer');

  expect(store.role).toBe('customer');
  expect(setItemMock).toHaveBeenCalledWith('onboarding.role', 'customer');
});

test('completeOnboarding marks it done and stores it', async () => {
  const store = await hydratedStore();

  store.completeOnboarding();

  expect(store.hasCompletedOnboarding).toBe(true);
  expect(setItemMock).toHaveBeenCalledWith('onboarding.hasCompletedOnboarding', 'true');
});

test('a failed write keeps this session correct', async () => {
  const store = await hydratedStore();
  setItemMock.mockRejectedValue(new Error('storage full'));

  store.selectRole('provider');
  store.completeOnboarding();
  await settle();

  expect(store.role).toBe('provider');
  expect(store.hasCompletedOnboarding).toBe(true);
});
