import { expect, test } from '@jest/globals';

import { formatDayAtTime } from '@/lib/dateTime';
import type { RequestStatus } from '@/lib/enums';

import { cancelPrompt, type CancelSubject } from './cancelText';

// A visit at 20 Nov 10:00 in Beirut, 08:00 UTC.
const AT = '2026-11-20T10:00:00.000';
const DAYS_BEFORE = new Date(Date.UTC(2026, 10, 17, 8, 0));
const DAY_BEFORE_LESS_A_MINUTE = new Date(Date.UTC(2026, 10, 19, 7, 59));
const DAY_BEFORE = new Date(Date.UTC(2026, 10, 19, 8, 0));
const PASSED = new Date(Date.UTC(2026, 10, 20, 9, 0));

const LATE = 'This is less than a day before the visit.';
const NEW_TIME = 'If the time is the problem, you can propose a new one instead.';

function subject(overrides: Partial<CancelSubject> = {}): CancelSubject {
  return {
    status: 'scheduled',
    name: 'Elie Nassar',
    at: AT,
    canProposeTime: false,
    ...overrides,
  };
}

test('a booked job names the visit that is freed, and that it is final', () => {
  expect(cancelPrompt(subject(), DAYS_BEFORE)).toEqual({
    title: 'Cancel this job?',
    message: `The visit on ${formatDayAtTime(AT)} is freed and Elie Nassar is told. This can't be undone.`,
    offersNewTime: false,
  });
});

test('a booked visit that can still move offers a new time instead, after the warning', () => {
  expect(cancelPrompt(subject({ canProposeTime: true }), DAY_BEFORE)).toEqual({
    title: 'Cancel this job?',
    message: `The visit on ${formatDayAtTime(AT)} is freed and Elie Nassar is told. ${LATE} This can't be undone. ${NEW_TIME}`,
    offersNewTime: true,
  });
});

test.each<[RequestStatus]>([['pending'], ['in_progress']])(
  'a %s job never offers a new time, even when a visit could move',
  (status) => {
    const prompt = cancelPrompt(subject({ status, canProposeTime: true }), DAYS_BEFORE);
    expect(prompt.offersNewTime).toBe(false);
    expect(prompt.message.includes(NEW_TIME)).toBe(false);
  },
);

test.each<[string, Date, boolean]>([
  ['a day and a minute before', DAY_BEFORE_LESS_A_MINUTE, false],
  ['a day before', DAY_BEFORE, true],
  ['after the visit time passed', PASSED, false],
])('a booked job cancelled %s is called late: %p', (_name, now, late) => {
  const { message } = cancelPrompt(subject(), now);
  expect(message.includes(LATE)).toBe(late);
});

test('a request closes, the same whether or not a quote was sent, warned when its time is near', () => {
  expect(cancelPrompt(subject({ status: 'pending' }), DAYS_BEFORE)).toEqual({
    title: 'Cancel this request?',
    message: "The request closes and Elie Nassar is told. This can't be undone.",
    offersNewTime: false,
  });
  expect(cancelPrompt(subject({ status: 'pending' }), DAY_BEFORE).message).toBe(
    `The request closes and Elie Nassar is told. ${LATE} This can't be undone.`,
  );
});

test('a job under way says what ending it loses, with no late warning', () => {
  const prompt = cancelPrompt(subject({ status: 'in_progress', name: 'Rana Khoury' }), DAY_BEFORE);
  expect(prompt).toEqual({
    title: 'Cancel a job under way?',
    message:
      "It ends without being completed, so it can't be marked paid or reviewed. Rana Khoury is told. This can't be undone.",
    offersNewTime: false,
  });
});

test('a booked job with no visit time still reads', () => {
  expect(cancelPrompt(subject({ at: null }), DAYS_BEFORE).message).toBe(
    "The visit is freed and Elie Nassar is told. This can't be undone.",
  );
});
