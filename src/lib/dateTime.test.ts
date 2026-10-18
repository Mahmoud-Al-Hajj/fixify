import { expect, test } from '@jest/globals';

import { formatSlotStart, isWallClock, parseWallClock } from './dateTime';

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
});
