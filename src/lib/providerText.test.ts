import { expect, test } from '@jest/globals';

import { providerDetails } from './providerText';

test.each([
  ['Metn', 8, 'Metn · 8 years experience'],
  ['Metn', 1, 'Metn · 1 year experience'],
  ['Metn', 0, 'Metn · Less than 1 year experience'],
  [null, 8, '8 years experience'],
  ['Metn', null, 'Metn'],
  [null, null, null],
])('area %p and %p years read as %p', (area, yearsExperience, expected) => {
  expect(providerDetails({ area, yearsExperience })).toBe(expected);
});
