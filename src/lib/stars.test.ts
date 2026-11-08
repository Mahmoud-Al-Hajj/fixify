import { expect, test } from '@jest/globals';

import { formatRating, ratedAverage, starFills } from './stars';

test.each([
  [4.8, '4.8'],
  [4, '4.0'],
  [4.26, '4.3'],
])('formats %p as %p', (average, expected) => {
  expect(formatRating(average)).toBe(expected);
});

test('a rating counts only with reviews and an average', () => {
  expect(ratedAverage({ average: 4.5, count: 3 })).toBe(4.5);
  expect(ratedAverage({ average: 4.5, count: 0 })).toBeNull();
  expect(ratedAverage({ average: null, count: 3 })).toBeNull();
});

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
