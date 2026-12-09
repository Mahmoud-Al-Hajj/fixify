import { beforeEach, expect, jest, test } from '@jest/globals';

import { loadFonts } from '@/lib/fonts';

import { FontStore } from './FontStore';

jest.mock('@/lib/fonts', () => ({ loadFonts: jest.fn() }));

const loadFontsMock = jest.mocked(loadFonts);

beforeEach(() => {
  jest.resetAllMocks();
});

test('settles once the fonts have loaded', async () => {
  loadFontsMock.mockResolvedValue(undefined);
  const store = new FontStore();
  expect(store.isSettled).toBe(false);

  await store.load();

  expect(store.isSettled).toBe(true);
  expect(store.didFail).toBe(false);
});

test('a failed load still settles, so the app opens in the system font', async () => {
  loadFontsMock.mockRejectedValue(new Error('font asset missing'));
  const store = new FontStore();

  await store.load();

  expect(store.isSettled).toBe(true);
  expect(store.didFail).toBe(true);
});
