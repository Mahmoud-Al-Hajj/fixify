import { beforeEach, expect, jest, test } from '@jest/globals';

import { saveRequestItems, type RequestItem, type SaveRequestItemsResponse } from '@/api/requests';
import { ApiError } from '@/lib/apiClient';
import { authStore } from '@/stores/auth/AuthStore';

import {
  PART_NAME_MISSING_MESSAGE,
  PART_QUANTITY_MESSAGE,
  PARTS_MAX,
  PARTS_NOT_SAVED_MESSAGE,
  PartsFormStore,
  partsFormStore,
  type PartField,
} from './PartsFormStore';

jest.mock('@/api/requests', () => ({ saveRequestItems: jest.fn() }));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));

const saveMock = jest.mocked(saveRequestItems);

// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const trap: RequestItem = {
  id: 'i-1',
  name: 'Trap washer',
  quantity: 2,
  unit: 'piece',
  estimatedUnitPrice: '12.50',
  source: 'ai',
};
const tape: RequestItem = {
  id: 'i-2',
  name: 'Teflon tape',
  quantity: 1,
  unit: null,
  estimatedUnitPrice: null,
  source: 'ai',
};

const saved: SaveRequestItemsResponse = { items: [] };

function opened(items: RequestItem[] = [trap, tape]): PartsFormStore {
  const store = new PartsFormStore();
  store.open('r-1', items);
  return store;
}

beforeEach(() => {
  jest.resetAllMocks();
  saveMock.mockResolvedValue(saved);
});

test('open shows each part as text, a missing price blank', () => {
  const store = opened();

  expect(store.rows.map(({ name, quantity, price }) => [name, quantity, price])).toEqual([
    ['Trap washer', '2', '12.50'],
    ['Teflon tape', '1', ''],
  ]);
  expect(store.isDirty).toBe(false);
});

test('an edited, kept part sends its id and unit, trimmed', async () => {
  const store = opened([trap]);
  store.setField('i-1', 'name', ' Big washer ');
  store.setField('i-1', 'quantity', ' 3 ');
  store.setField('i-1', 'price', ' 6.5 ');

  await expect(store.submit()).resolves.toBe(true);

  expect(saveMock).toHaveBeenCalledTimes(1);
  expect(saveMock).toHaveBeenCalledWith('r-1', {
    items: [
      { id: 'i-1', name: 'Big washer', quantity: 3, unit: 'piece', estimatedUnitPrice: '6.5' },
    ],
  });
});

test('a new part has no id or unit, and a blank price is null', async () => {
  const store = opened([]);
  store.addRow();
  store.setField(store.rows[0].key, 'name', 'Hose clamp');

  await store.submit();

  expect(saveMock).toHaveBeenCalledWith('r-1', {
    items: [{ name: 'Hose clamp', quantity: 1, unit: null, estimatedUnitPrice: null }],
  });
});

test('a removed part is left out, and an empty list can be saved', async () => {
  const store = opened([trap]);
  store.removeRow('i-1');

  await store.submit();

  expect(saveMock).toHaveBeenCalledWith('r-1', { items: [] });
});

test('a zero price is allowed on a part', async () => {
  const store = opened([{ ...trap, estimatedUnitPrice: '0.00' }]);

  await expect(store.submit()).resolves.toBe(true);
});

test.each<[PartField, string, string]>([
  ['name', '   ', PART_NAME_MISSING_MESSAGE],
  ['name', 'x'.repeat(121), 'Keep it to 120 characters or fewer'],
  ['quantity', '0', PART_QUANTITY_MESSAGE],
  ['quantity', '1.5', PART_QUANTITY_MESSAGE],
  ['quantity', '65536', PART_QUANTITY_MESSAGE],
  ['price', '12.345', 'Enter a price like 40 or 40.50'],
])('%s of %p is refused before sending', async (field, text, message) => {
  const store = opened([trap]);
  store.setField('i-1', field, text);
  expect(store.rowErrors).toEqual({});

  await expect(store.submit()).resolves.toBe(false);

  expect(store.rowErrors['i-1'][field]).toBe(message);
  expect(saveMock).not.toHaveBeenCalled();
});

test('no more than the server allows can be added', () => {
  const store = opened([]);
  for (let i = 0; i < PARTS_MAX + 5; i++) store.addRow();

  expect(store.rows).toHaveLength(PARTS_MAX);
  expect(store.canAddRow).toBe(false);
});

test('a return to the same job keeps unsaved edits', () => {
  const store = opened([trap]);
  store.setField('i-1', 'name', 'Edited');

  store.open('r-1', [trap]);

  expect(store.rows[0].name).toBe('Edited');
});

test('another job, or a return after saving, starts from the list given', async () => {
  const store = opened([trap]);
  store.setField('i-1', 'name', 'Edited');
  await store.submit();

  store.open('r-1', [tape]);
  expect(store.rows.map(({ name }) => name)).toEqual(['Teflon tape']);

  store.setField('i-2', 'name', 'Edited');
  store.open('r-2', [trap]);
  expect(store.rows.map(({ name }) => name)).toEqual(['Trap washer']);
});

// docs/decisions.md, "A form that leaves on success stays submitting".
test('a saved list stays submitting until the form opens again', async () => {
  const store = opened();

  expect(await store.submit()).toBe(true);
  expect(store.isSubmitting).toBe(true);

  store.open('r-1', [trap]);

  expect(store.isSubmitting).toBe(false);
});

test.each(['CONFLICT', 'INVALID_TRANSITION'])(
  'a 409 %s says the job changed and keeps the edits',
  async (code) => {
    saveMock.mockRejectedValue(new ApiError(409, code, 'closed'));
    const store = opened([trap]);
    store.setField('i-1', 'name', 'Edited');

    await expect(store.submit()).resolves.toBe(false);

    expect(store.error).toBe(PARTS_NOT_SAVED_MESSAGE);
    expect(store.rows[0].name).toBe('Edited');
    expect(store.isSubmitting).toBe(false);
  },
);

test('any other failure shows its message and is not retried', async () => {
  saveMock.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  const store = opened([trap]);

  await store.submit();

  expect(store.error).toBe('Could not reach');
  expect(saveMock).toHaveBeenCalledTimes(1);
});

test('a second save while one is waiting sends nothing', async () => {
  const store = opened([trap]);

  const first = store.submit();
  await expect(store.submit()).resolves.toBe(false);
  await first;

  expect(saveMock).toHaveBeenCalledTimes(1);
});

test('sign-out clears the form', () => {
  partsFormStore.open('r-1', [trap]);

  signOut();

  expect(partsFormStore.jobId).toBeNull();
  expect(partsFormStore.rows).toEqual([]);
});
