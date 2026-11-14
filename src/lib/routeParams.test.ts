import { expect, test } from '@jest/globals';

import { positiveIntParam, uuidParam } from './routeParams';

const ID = '3f2b8c1e-7a4d-4e9b-8c21-5d6f7a8b9c0d';

test('a well-formed uuid comes back unchanged, in either case', () => {
  expect(uuidParam(ID)).toBe(ID);
  expect(uuidParam(ID.toUpperCase())).toBe(ID.toUpperCase());
});

test.each([
  [undefined],
  [''],
  ['not-a-uuid'],
  [`${ID}0`],
  [` ${ID}`],
  [ID.replace(/-/g, '')],
  ['gf2b8c1e-7a4d-4e9b-8c21-5d6f7a8b9c0d'],
])('%p is no uuid', (value) => {
  expect(uuidParam(value)).toBeNull();
});

test.each([
  ['1', 1],
  ['3', 3],
  ['1440', 1440],
])('%p is the whole number %p', (value, expected) => {
  expect(positiveIntParam(value)).toBe(expected);
});

test.each([[undefined], [''], ['0'], ['03'], ['-3'], ['1.5'], ['3a'], [' 3']])(
  '%p is no positive whole number',
  (value) => {
    expect(positiveIntParam(value)).toBeNull();
  },
);
