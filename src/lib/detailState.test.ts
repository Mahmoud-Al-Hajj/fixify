import { expect, test } from '@jest/globals';

import { DETAIL_STATE, detailState, type DetailInputs } from './detailState';

const current: DetailInputs = { hasId: true, isCurrent: true, hasItem: false, error: null };

test('no id is missing, whatever the store holds', () => {
  expect(detailState({ ...current, hasId: false, hasItem: true, error: 'x' })).toBe(
    DETAIL_STATE.MISSING,
  );
});

test('the held item is ready, even after a failed refresh', () => {
  expect(detailState({ ...current, hasItem: true })).toBe(DETAIL_STATE.READY);
  expect(detailState({ ...current, hasItem: true, error: 'Offline' })).toBe(DETAIL_STATE.READY);
});

test('an error with nothing held is an error', () => {
  expect(detailState({ ...current, error: 'Offline' })).toBe(DETAIL_STATE.ERROR);
});

test('nothing held and no error is loading', () => {
  expect(detailState(current)).toBe(DETAIL_STATE.LOADING);
});

test("another id's item or error still reads as loading", () => {
  expect(detailState({ ...current, isCurrent: false, hasItem: true })).toBe(DETAIL_STATE.LOADING);
  expect(detailState({ ...current, isCurrent: false, error: 'Offline' })).toBe(
    DETAIL_STATE.LOADING,
  );
});
