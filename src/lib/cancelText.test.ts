import { expect, test } from '@jest/globals';

import { formatDayAtTime } from '@/lib/dateTime';

import { cancelPrompt } from './cancelText';

// A visit at 20 Nov 10:00 in Beirut, 08:00 UTC.
const AT = '2026-11-20T10:00:00.000';
const DAYS_BEFORE = new Date(Date.UTC(2026, 10, 17, 8, 0));
const DAY_BEFORE_LESS_A_MINUTE = new Date(Date.UTC(2026, 10, 19, 7, 59));
const DAY_BEFORE = new Date(Date.UTC(2026, 10, 19, 8, 0));
const PASSED = new Date(Date.UTC(2026, 10, 20, 9, 0));

const LATE = 'This is less than a day before the visit.';

test('a booked job names the visit that is freed, and that it is final', () => {
  expect(cancelPrompt({ status: 'scheduled', name: 'Elie Nassar', at: AT }, DAYS_BEFORE)).toEqual({
    title: 'Cancel this job?',
    message: `The visit on ${formatDayAtTime(AT)} is freed and Elie Nassar is told. This can't be undone.`,
  });
});

test.each<[string, Date, boolean]>([
  ['a day and a minute before', DAY_BEFORE_LESS_A_MINUTE, false],
  ['a day before', DAY_BEFORE, true],
  ['after the visit time passed', PASSED, false],
])('a booked job cancelled %s is called late: %p', (_name, now, late) => {
  const { message } = cancelPrompt({ status: 'scheduled', name: 'Elie Nassar', at: AT }, now);
  expect(message.includes(LATE)).toBe(late);
});

test('a request closes, the same whether or not a quote was sent, warned when its time is near', () => {
  expect(cancelPrompt({ status: 'pending', name: 'Elie Nassar', at: AT }, DAYS_BEFORE)).toEqual({
    title: 'Cancel this request?',
    message: "The request closes and Elie Nassar is told. This can't be undone.",
  });
  expect(cancelPrompt({ status: 'pending', name: 'Elie Nassar', at: AT }, DAY_BEFORE).message).toBe(
    `The request closes and Elie Nassar is told. ${LATE} This can't be undone.`,
  );
});

test('a job under way says what ending it loses, with no late warning', () => {
  expect(cancelPrompt({ status: 'in_progress', name: 'Rana Khoury', at: AT }, DAY_BEFORE)).toEqual({
    title: 'Cancel a job under way?',
    message:
      "It ends without being completed, so it can't be marked paid or reviewed. Rana Khoury is told. This can't be undone.",
  });
});

test('a booked job with no visit time still reads', () => {
  expect(
    cancelPrompt({ status: 'scheduled', name: 'Elie Nassar', at: null }, DAYS_BEFORE).message,
  ).toBe("The visit is freed and Elie Nassar is told. This can't be undone.");
});
