import { expect, test } from '@jest/globals';

import { isAvailableToday, providerDetails, todaySummary } from './providerText';

const NOW = new Date(2026, 10, 11, 9, 0);

test.each([
  ['2026-11-11T14:00:00.000', true],
  ['2026-11-11T23:30:00.000', true],
  ['2026-11-12T08:00:00.000', false],
  [null, false],
])('a first slot at %p is available today: %p', (earliestSlot, expected) => {
  expect(isAvailableToday(earliestSlot, NOW)).toBe(expected);
});

test.each([
  [2, 1, 'Today: 2 visits · 1 request to answer'],
  [1, 3, 'Today: 1 visit · 3 requests to answer'],
  [1, 0, 'Today: 1 visit'],
  [0, 3, 'Today: no visits · 3 requests to answer'],
  [0, 0, 'No visits today'],
])('%p visits and %p to answer read as %p', (visits, toAnswer, expected) => {
  expect(todaySummary(visits, toAnswer)).toBe(expected);
});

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
