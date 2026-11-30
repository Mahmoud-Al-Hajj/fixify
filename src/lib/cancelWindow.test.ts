import { expect, test } from '@jest/globals';

import { cancelReasonsFor, cancelWindowState, type CancelWindowState } from '@/lib/cancelWindow';

// The visit is 9 Nov 10:00–11:00 in Beirut (08:00–09:00 UTC); the window
// closes at 07:00 Beirut (05:00 UTC).
const WINDOW = {
  closesAt: '2026-11-09T07:00:00.000',
  reopensAt: '2026-11-09T11:00:00.000',
};
const utc = (hour: number, minute = 0) => new Date(Date.UTC(2026, 10, 9, hour, minute));

test.each<[string, Date, CancelWindowState]>([
  ['the day before: free until it closes', new Date(Date.UTC(2026, 10, 8, 12)), 'freeUntil'],
  ['a minute before it closes', utc(4, 59), 'freeUntil'],
  ['exactly at closesAt: closed', utc(5), 'closed'],
  ['during the visit', utc(8, 30), 'closed'],
  ['a minute before the visit ends', utc(8, 59), 'closed'],
  ['at the visit end (a missed visit): open again', utc(9), 'none'],
])('%s', (_name, now, state) => {
  expect(cancelWindowState(WINDOW, now)).toBe(state);
});

test('no window, no limit', () => {
  expect(cancelWindowState(null, utc(8))).toBe('none');
});

test('each side picks from its own reasons, and only Other inside the window', () => {
  expect(cancelReasonsFor('customer', 'freeUntil')).toEqual([
    'changed_plans',
    'found_someone_else',
    'provider_no_show',
    'other',
  ]);
  expect(cancelReasonsFor('provider', 'none')).toEqual([
    'cannot_make_it',
    'customer_no_show',
    'job_not_suitable',
    'other',
  ]);
  expect(cancelReasonsFor('customer', 'closed')).toEqual(['other']);
  expect(cancelReasonsFor('provider', 'closed')).toEqual(['other']);
});
