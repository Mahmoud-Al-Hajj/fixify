import { expect, test } from '@jest/globals';

import { starFills } from './stars';

test.each([
  [5, ['full', 'full', 'full', 'full', 'full']],
  [4, ['full', 'full', 'full', 'full', 'empty']],
  [4.3, ['full', 'full', 'full', 'full', 'half']],
  [4.8, ['full', 'full', 'full', 'full', 'full']],
  [2.5, ['full', 'full', 'half', 'empty', 'empty']],
  [0.2, ['empty', 'empty', 'empty', 'empty', 'empty']],
  [0, ['empty', 'empty', 'empty', 'empty', 'empty']],
  [7, ['full', 'full', 'full', 'full', 'full']],
  [-1, ['empty', 'empty', 'empty', 'empty', 'empty']],
])('gives %p the stars %p', (value, expected) => {
  expect(starFills(value)).toEqual(expected);
});
