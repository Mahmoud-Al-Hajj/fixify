import { expect, test } from '@jest/globals';

import { formatPrice, isPrice } from './price';

test.each([
  ['55.50', '$55.50'],
  ['0.00', '$0.00'],
  ['999.99', '$999.99'],
  ['1250.00', '$1,250.00'],
  ['12345678.90', '$12,345,678.90'],
])('formats %s as %s', (value, expected) => {
  expect(isPrice(value)).toBe(true);
  expect(formatPrice(value)).toBe(expected);
});

test.each(['55.5', '55', '-1.00', '1e3', '123456789.00', ' 55.50', '', 'abc'])(
  'refuses %p',
  (value) => {
    expect(isPrice(value)).toBe(false);
    expect(() => formatPrice(value)).toThrow('Not a price');
  },
);
