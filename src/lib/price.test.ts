import { expect, test } from '@jest/globals';

import {
  formatPrice,
  isBelowPrice,
  isFree,
  isPrice,
  partPriceProblem,
  quotePriceProblem,
  ratePriceProblem,
  returnPriceProblem,
} from './price';

test.each(['', '   ', '35', '35.50', ' 0.01 '])('a rate of %p is fine', (text) => {
  expect(ratePriceProblem(text)).toBeUndefined();
});

test.each([
  ['0', 'The price must be more than 0'],
  ['0.00', 'The price must be more than 0'],
  ['abc', 'Enter a price like 40 or 40.50'],
])('a rate of %p says: %s', (text, problem) => {
  expect(ratePriceProblem(text)).toBe(problem);
});

test.each(['', '   ', '0', '0.00', '12.5', ' 12.50 '])('a part price of %p is fine', (text) => {
  expect(partPriceProblem(text)).toBeUndefined();
});

test.each(['abc', '12.345', '-1', '123456789'])('a part price of %p is refused', (text) => {
  expect(partPriceProblem(text)).toBe('Enter a price like 40 or 40.50');
});

test.each([
  ['55.50', '$55.50'],
  ['0.00', 'Free'],
  ['999.99', '$999.99'],
  ['1250.00', '$1,250.00'],
  ['12345678.90', '$12,345,678.90'],
])('formats %s as %s', (value, expected) => {
  expect(isPrice(value)).toBe(true);
  expect(formatPrice(value)).toBe(expected);
});

test.each([
  ['39.99', '40.00', true],
  ['40', '40.00', false],
  ['40.5', '40.50', false],
  ['40.4', '40.50', true],
  ['0.01', '0.00', false],
  [' 12 ', '12.01', true],
  ['abc', '40.00', false],
  ['10', 'abc', false],
])('isBelowPrice(%p, %p) is %p', (typed, cap, expected) => {
  expect(isBelowPrice(typed, cap)).toBe(expected);
});

test.each([
  ['39.99', undefined],
  ['40', 'Enter less than $40.00'],
  ['0', 'The price must be more than 0'],
  ['', 'Enter a price'],
])('a return visit price of %p under $40.00 says: %p', (typed, problem) => {
  expect(returnPriceProblem(typed, '40.00')).toBe(problem);
});

test.each([
  ['0.00', true],
  ['000.00', true],
  ['0.01', false],
  ['10.00', false],
  ['0', false],
  ['abc', false],
])('isFree(%p) is %p', (value, expected) => {
  expect(isFree(value)).toBe(expected);
});

test.each(['55.5', '55', '-1.00', '1e3', '123456789.00', ' 55.50', '', 'abc'])(
  'refuses %p',
  (value) => {
    expect(isPrice(value)).toBe(false);
    expect(() => formatPrice(value)).toThrow('Not a price');
  },
);

test.each(['40', '40.5', '40.50', ' 40 ', '0.01', '12345678.99'])(
  'a quote of "%s" is accepted, as the server accepts it',
  (text) => {
    expect(quotePriceProblem(text)).toBeUndefined();
  },
);

test.each([
  ['', 'Enter a price'],
  ['   ', 'Enter a price'],
  ['40.555', 'Enter a price like 40 or 40.50'],
  ['$40', 'Enter a price like 40 or 40.50'],
  ['40,5', 'Enter a price like 40 or 40.50'],
  ['123456789', 'Enter a price like 40 or 40.50'],
  ['-5', 'Enter a price like 40 or 40.50'],
  ['0', 'The price must be more than 0'],
  ['0.00', 'The price must be more than 0'],
])('a quote of "%s" says: %s', (text, problem) => {
  expect(quotePriceProblem(text)).toBe(problem);
});
