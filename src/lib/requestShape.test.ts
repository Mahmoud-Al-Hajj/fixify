import { expect, test } from '@jest/globals';

import { isWellFormedReturnOf } from './requestShape';

const returnOf = { requestId: 'r-0', price: '110.00', completedAt: '2026-11-29T15:30:00.000' };

test.each([
  ['none', null, true],
  ['a price and a wall-clock time', returnOf, true],
  ['a free original (a chain)', { ...returnOf, price: '0.00' }, true],
  ['a price as a number string without cents', { ...returnOf, price: '110' }, false],
  ['a UTC time', { ...returnOf, completedAt: '2026-11-29T13:30:00.000Z' }, false],
])('a return link, %s', (_name, value, expected) => {
  expect(isWellFormedReturnOf(value)).toBe(expected);
});
