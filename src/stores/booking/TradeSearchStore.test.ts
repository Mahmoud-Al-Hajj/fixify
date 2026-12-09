import { expect, jest, test } from '@jest/globals';
import { observable, runInAction } from 'mobx';

import type { Category } from '@/api/categories';
import { authStore } from '@/stores/auth/AuthStore';

import { TradeSearchStore, tradeSearchStore } from './TradeSearchStore';

// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));
// The singleton's source; each test builds its own.
jest.mock('@/stores/app/CategoriesStore', () => ({ categoriesStore: { categories: [] } }));

const signOut = jest.mocked(authStore.onSignOut).mock.calls[0][0];

function storeWith(categories: Category[]) {
  // Writable here, so a test can stand in for the load.
  const source = observable<{ categories: Category[] }>({ categories });
  return { store: new TradeSearchStore(source), source };
}

test('lists every trade until something is typed', () => {
  const { store } = storeWith([
    { id: 1, name: 'Electrician' },
    { id: 2, name: 'Plumber' },
  ]);

  expect(store.hasQuery).toBe(false);
  expect(store.results.map((trade) => trade.id)).toEqual([1, 2]);
});

test('narrows the trades to what was typed, and clears', () => {
  const { store } = storeWith([
    { id: 1, name: 'Electrician' },
    { id: 2, name: 'Plumber' },
  ]);

  store.setQuery('leak');
  expect(store.hasQuery).toBe(true);
  expect(store.results.map((trade) => trade.id)).toEqual([2]);

  store.clear();
  expect(store.query).toBe('');
  expect(store.results).toHaveLength(2);
});

test('only spaces is no query', () => {
  const { store } = storeWith([]);

  store.setQuery('   ');

  expect(store.hasQuery).toBe(false);
});

test('follows the trades once they load', () => {
  const { store, source } = storeWith([]);
  store.setQuery('plumb');
  expect(store.results).toEqual([]);

  runInAction(() => {
    source.categories = [{ id: 2, name: 'Plumber' }];
  });

  expect(store.results.map((trade) => trade.id)).toEqual([2]);
});

test('sign-out clears what was typed', () => {
  tradeSearchStore.setQuery('leak');

  signOut();

  expect(tradeSearchStore.query).toBe('');
});
