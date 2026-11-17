import { expect, test } from '@jest/globals';

import { LOAD_STATE, listLoadState } from './loadState';

test('nothing loaded and no error is loading', () => {
  expect(listLoadState({ hasLoaded: false, isEmpty: false, error: null })).toBe(LOAD_STATE.LOADING);
});

test('a failed first load is an error', () => {
  expect(listLoadState({ hasLoaded: false, isEmpty: false, error: 'Offline' })).toBe(
    LOAD_STATE.ERROR,
  );
});

test('a loaded list is ready, or empty with nothing in it', () => {
  expect(listLoadState({ hasLoaded: true, isEmpty: false, error: null })).toBe(LOAD_STATE.READY);
  expect(listLoadState({ hasLoaded: true, isEmpty: true, error: null })).toBe(LOAD_STATE.EMPTY);
});

test('a failed reload keeps what loaded', () => {
  expect(listLoadState({ hasLoaded: true, isEmpty: false, error: 'Offline' })).toBe(
    LOAD_STATE.READY,
  );
  expect(listLoadState({ hasLoaded: true, isEmpty: true, error: 'Offline' })).toBe(
    LOAD_STATE.EMPTY,
  );
});
