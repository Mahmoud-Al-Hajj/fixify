import { expect, test } from '@jest/globals';

import {
  HALF_HOURS,
  hoursSummary,
  isOneWindowEveryDay,
  parseWeekday,
  timeLabel,
} from './workingHours';

const day = (weekday: number, startTime = '09:00', endTime = '17:00') => ({
  weekday,
  startTime,
  endTime,
});

test('the times run from 06:00 to 22:00 in 30-minute steps', () => {
  expect(HALF_HOURS).toHaveLength(33);
  expect(HALF_HOURS.slice(0, 3)).toEqual(['06:00', '06:30', '07:00']);
  expect(HALF_HOURS.at(-1)).toBe('22:00');
});

test('a label drops the leading zero', () => {
  expect(timeLabel('09:30')).toBe('9:30');
  expect(timeLabel('17:00')).toBe('17:00');
});

test.each([
  [[], "Not set: customers can't book you"],
  [[1, 2, 3, 4, 5].map((d) => day(d)), 'Mon–Fri, 9:00–17:00'],
  [[6, 0].map((d) => day(d, '10:00', '14:30')), 'Sat, Sun, 10:00–14:30'],
  [[1, 3, 6].map((d) => day(d)), 'Mon, Wed, Sat, 9:00–17:00'],
  [[day(1), day(2, '10:00', '17:00')], 'Different hours by day'],
  [[day(1, '08:00', '12:00'), day(1, '13:00', '17:00')], 'Different hours by day'],
])('summary of %j is %s', (hours, expected) => {
  expect(hoursSummary(hours)).toBe(expected);
});

test('one window on every day is what the form can show', () => {
  expect(isOneWindowEveryDay([day(1), day(2)])).toBe(true);
  expect(isOneWindowEveryDay([day(1), day(1, '18:00', '20:00')])).toBe(false);
});

test.each([
  ['0', 0],
  ['6', 6],
  ['7', null],
  ['1.5', null],
  ['', null],
  [undefined, null],
])("a route's weekday %j is %j", (value, expected) => {
  expect(parseWeekday(value)).toBe(expected);
});
