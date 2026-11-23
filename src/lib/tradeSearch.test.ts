import { expect, test } from '@jest/globals';

import type { Category } from '@/api/categories';

import { matchTrades } from './tradeSearch';

const trades: Category[] = [
  { id: 1, name: 'Electrician' },
  { id: 2, name: 'Plumber' },
  { id: 3, name: 'AC & Refrigeration' },
  { id: 4, name: 'Carpenter' },
  { id: 10, name: 'Locksmith' },
  { id: 8, name: 'Aluminium & Glass' },
  { id: 99, name: 'Roofing' },
];

function names(query: string): string[] {
  return matchTrades(trades, query).map((trade) => trade.name);
}

test('nothing typed, every trade in the server order', () => {
  expect(names('')).toEqual(trades.map((trade) => trade.name));
  expect(names('   ')).toEqual(trades.map((trade) => trade.name));
});

test('finds a trade by part of its name, ignoring case and spaces', () => {
  expect(names('plum')).toEqual(['Plumber']);
  expect(names('  ELECTRIC ')).toEqual(['Electrician']);
});

test('finds a trade by an everyday word, Lebanese ones too', () => {
  expect(names('leak')).toEqual(['Plumber']);
  expect(names('sangare')).toEqual(['Plumber']);
  expect(names('Kahrabje')).toEqual(['Electrician']);
});

test('finds a trade from a sentence', () => {
  expect(names('my sink is leaking')).toEqual(['Plumber']);
  expect(names('the fridge stopped cooling')).toEqual(['AC & Refrigeration']);
});

test('a short word does not match inside another one', () => {
  expect(names('replace')).toEqual([]);
});

test('one word can lead to several trades', () => {
  expect(names('door')).toEqual(['Carpenter', 'Locksmith', 'Aluminium & Glass']);
  expect(names('water heater')).toEqual(['Electrician', 'Plumber']);
});

test('trades matched by name come before those matched by a word', () => {
  // "Refrigeration" by name; "breaker", "sangare" and "furniture" by a word.
  expect(names('re')).toEqual(['AC & Refrigeration', 'Electrician', 'Plumber', 'Carpenter']);
});

test('each word of a sentence can lead to its own trade', () => {
  expect(names('glass door')).toEqual(['Carpenter', 'Locksmith', 'Aluminium & Glass']);
});

test('a trade with no words is found by its name only', () => {
  expect(names('roof')).toEqual(['Roofing']);
  expect(names('gutter')).toEqual([]);
});
