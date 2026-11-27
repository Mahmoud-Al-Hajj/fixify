import { expect, test } from '@jest/globals';

import {
  dayHeading,
  formatDate,
  formatDay,
  formatDayAtTime,
  formatDayOfMonth,
  formatDuration,
  formatSlotStart,
  formatTime,
  formatTimeRange,
  formatWeekdayShort,
  hasPassed,
  isOnDate,
  isWallClock,
  minutesBetween,
  parseWallClock,
  wallClockToInstant,
} from './dateTime';

// Lebanon is UTC+2 in winter and UTC+3 in summer, switching at midnight on
// the last Sunday of March (29 Mar 2026) and of October (25 Oct 2026).
test.each([
  ['winter, +2', '2026-01-15T10:00:00.000', Date.UTC(2026, 0, 15, 8, 0)],
  ['summer, +3', '2026-07-15T10:00:00.000', Date.UTC(2026, 6, 15, 7, 0)],
  ['the day before summer time', '2026-03-28T10:00:00.000', Date.UTC(2026, 2, 28, 8, 0)],
  ['the spring switch day', '2026-03-29T10:00:00.000', Date.UTC(2026, 2, 29, 7, 0)],
  ['the day before winter time', '2026-10-24T10:00:00.000', Date.UTC(2026, 9, 24, 7, 0)],
  ['the autumn switch day', '2026-10-25T10:00:00.000', Date.UTC(2026, 9, 25, 8, 0)],
  ['late evening, near the date line', '2026-11-09T23:30:00.000', Date.UTC(2026, 10, 9, 21, 30)],
])('wallClockToInstant, %s', (_name, value, expected) => {
  expect(wallClockToInstant(value).getTime()).toBe(expected);
});

test('wallClockToInstant refuses a malformed time', () => {
  expect(() => wallClockToInstant('2026-11-09 10:00')).toThrow();
});

test.each([
  ['the same day', '2026-11-10T14:00:00.000', true],
  ['just after midnight', '2026-11-10T00:00:00.000', true],
  ['just before midnight', '2026-11-10T23:59:00.000', true],
  ['the day before', '2026-11-09T23:59:00.000', false],
  ['the day after', '2026-11-11T00:00:00.000', false],
  ['the same day a year on', '2027-11-10T14:00:00.000', false],
])('isOnDate, %s', (_name, value, expected) => {
  // Local time, as the phone reads its own date.
  expect(isOnDate(value, new Date(2026, 10, 10, 9, 30))).toBe(expected);
});

test('parses the digits as they are', () => {
  expect(parseWallClock('2026-10-20T09:05:00.000')).toEqual({
    year: 2026,
    month: 10,
    day: 20,
    hour: 9,
    minute: 5,
  });
});

test('formats in the given locale', () => {
  expect(formatSlotStart('2026-10-20T09:00:00.000', 'en-GB')).toBe('Tue 20 Oct, 9:00');
});

// jest.globalSetup.ts runs the suite in Pacific/Kiritimati (UTC+14), standing
// in for a phone set to a zone other than Beirut. The local hour of 09:00 UTC
// shows that zone took effect.
test('the device zone does not shift the time', () => {
  expect(new Date(Date.UTC(2026, 9, 20, 9)).getHours()).toBe(23);

  expect(formatSlotStart('2026-10-20T09:00:00.000', 'en-GB')).toBe('Tue 20 Oct, 9:00');
  expect(formatSlotStart('2026-10-20T23:30:00.000', 'en-GB')).toBe('Tue 20 Oct, 23:30');
  expect(formatSlotStart('2026-10-21T00:15:00.000', 'en-GB')).toBe('Wed 21 Oct, 0:15');
});

test.each([
  ['en-GB', 'Sun 18 Oct', '14:00', '18 Oct 2026'],
  ['en-US', 'Sun, Oct 18', '2:00 PM', 'Oct 18, 2026'],
])('formats the day, time and date in %s', (locale, day, time, date) => {
  const value = '2026-10-18T14:00:00.000';
  expect(formatDay(value, locale)).toBe(day);
  expect(formatTime(value, locale)).toBe(time);
  expect(formatDate(value, locale)).toBe(date);
  expect(formatDayAtTime(value, locale)).toBe(`${day} at ${time}`);
});

test('a moment late at night keeps its own day and digits', () => {
  expect(formatDayAtTime('2026-10-18T23:30:00.000', 'en-GB')).toBe('Sun 18 Oct at 23:30');
});

test('a day tile reads the weekday and the day of the month', () => {
  expect(formatWeekdayShort('2026-11-11T09:00:00.000', 'en-GB')).toBe('Wed');
  expect(formatDayOfMonth('2026-11-11T09:00:00.000', 'en-GB')).toBe('11');
});

// Late evening in Beirut is already the next day at UTC+14; the digits win.
test('a late time keeps its own day', () => {
  expect(formatWeekdayShort('2026-10-18T23:30:00.000', 'en-GB')).toBe('Sun');
  expect(formatDayOfMonth('2026-10-18T23:30:00.000', 'en-GB')).toBe('18');
  expect(formatDay('2026-10-18T23:30:00.000', 'en-GB')).toBe('Sun 18 Oct');
  expect(formatTime('2026-10-18T23:30:00.000', 'en-GB')).toBe('23:30');
  expect(formatDate('2026-10-18T23:30:00.000', 'en-GB')).toBe('18 Oct 2026');
});

test.each([
  '2026-10-20T09:00:00.000Z',
  '2026-10-20T09:00:00.000+03:00',
  '2026-10-20 09:00:00.000',
  '2026-10-20T09:00:00',
  '2026-02-30T09:00:00.000',
  '2026-10-20T24:00:00.000',
  '',
])('refuses %p', (value) => {
  expect(isWallClock(value)).toBe(false);
  expect(() => parseWallClock(value)).toThrow('Not a wall-clock time');
  expect(() => formatSlotStart(value, 'en-GB')).toThrow('Not a wall-clock time');
  expect(() => formatDay(value, 'en-GB')).toThrow('Not a wall-clock time');
  expect(() => formatTime(value, 'en-GB')).toThrow('Not a wall-clock time');
  expect(() => formatDate(value, 'en-GB')).toThrow('Not a wall-clock time');
  expect(() => formatTimeRange(value, value, 'en-GB')).toThrow('Not a wall-clock time');
});

test('a time range joins start and end, unshifted', () => {
  expect(formatTimeRange('2026-10-18T14:00:00.000', '2026-10-18T15:30:00.000', 'en-GB')).toBe(
    '14:00 – 15:30',
  );
});

// Saturday 14 Nov 2026, just after midnight on the phone.
test.each([
  ['later the same day', '2026-11-14T23:59:00.000', 'Today'],
  ['the day before', '2026-11-13T00:00:00.000', 'Yesterday'],
  ['within the week', '2026-11-11T09:00:00.000', 'Wednesday'],
  ['six days before', '2026-11-08T09:00:00.000', 'Sunday'],
  ['a week before', '2026-11-07T09:00:00.000', 'Sat 7 Nov'],
  ['a day ahead', '2026-11-15T09:00:00.000', 'Sun 15 Nov'],
  ['another year', '2025-12-31T09:00:00.000', '31 Dec 2025'],
])('dayHeading, %s', (_name, value, heading) => {
  expect(dayHeading(value, new Date(2026, 10, 14, 0, 30), 'en-GB')).toBe(heading);
});

test('dayHeading counts days across a month and a year', () => {
  expect(dayHeading('2026-02-28T22:00:00.000', new Date(2026, 2, 1, 8), 'en-GB')).toBe('Yesterday');
  expect(dayHeading('2026-12-31T23:30:00.000', new Date(2027, 0, 1, 0, 10), 'en-GB')).toBe(
    'Yesterday',
  );
  expect(dayHeading('2026-12-28T09:00:00.000', new Date(2027, 0, 1, 9), 'en-GB')).toBe('Monday');
});

test.each([
  [45, '45 minutes'],
  [60, '1 hour'],
  [90, '1 hour 30 minutes'],
  [120, '2 hours'],
  [135, '2 hours 15 minutes'],
  [61, '1 hour 1 minute'],
])('formatDuration(%p) is %p', (minutes, label) => {
  expect(formatDuration(minutes)).toBe(label);
});

test('minutesBetween reads the wall-clock digits, across midnight and a DST switch', () => {
  expect(minutesBetween('2026-11-20T09:00:00.000', '2026-11-20T10:30:00.000')).toBe(90);
  expect(minutesBetween('2026-11-20T23:00:00.000', '2026-11-21T01:00:00.000')).toBe(120);
  // 25 Oct 2026: Beirut's clock goes back an hour at midnight; the digits still say 2 hours.
  expect(minutesBetween('2026-10-24T23:00:00.000', '2026-10-25T01:00:00.000')).toBe(120);
  expect(() => minutesBetween('2026-11-20T09:00:00Z', '2026-11-20T10:00:00.000')).toThrow();
});

test('hasPassed compares a Beirut wall-clock time with an instant', () => {
  // 20 Nov 10:00 in Beirut is 08:00 UTC (UTC+2).
  const tenInBeirut = '2026-11-20T10:00:00.000';
  expect(hasPassed(tenInBeirut, new Date(Date.UTC(2026, 10, 20, 7, 59)))).toBe(false);
  expect(hasPassed(tenInBeirut, new Date(Date.UTC(2026, 10, 20, 8, 0)))).toBe(true);
  // Summer time (UTC+3): 1 Jul 10:00 in Beirut is 07:00 UTC.
  expect(hasPassed('2026-07-01T10:00:00.000', new Date(Date.UTC(2026, 6, 1, 7, 1)))).toBe(true);
  expect(hasPassed('2026-07-01T10:00:00.000', new Date(Date.UTC(2026, 6, 1, 6, 59)))).toBe(false);
  // 23:59 in Beirut is 21:59 UTC the same day, so 21:58 UTC is still before it.
  expect(hasPassed('2026-11-20T23:59:00.000', new Date(Date.UTC(2026, 10, 20, 21, 58)))).toBe(
    false,
  );
});

test('hasPassed with minutes after waits that long past the time', () => {
  const tenInBeirut = '2026-11-20T10:00:00.000';
  expect(hasPassed(tenInBeirut, new Date(Date.UTC(2026, 10, 20, 8, 14)), 15)).toBe(false);
  expect(hasPassed(tenInBeirut, new Date(Date.UTC(2026, 10, 20, 8, 15)), 15)).toBe(true);
});
