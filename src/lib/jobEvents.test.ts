import { expect, test } from '@jest/globals';

import type { EventEntry } from '@/api/requests';
import { formatSlotStart } from '@/lib/dateTime';

import { declinedReturnLine, eventLine, eventMark, timelineItems } from './jobEvents';

const AT = '2026-11-09T10:00:00.000';

function entry(type: string, details: EventEntry['details'] = null): EventEntry {
  return { id: 'e1', type, at: '2026-11-07T10:15:00.000', actor: 'provider', details };
}

const textOf = (e: EventEntry) => eventLine(e, 'customer', 'Nour Khalil').text;

test.each<[string, EventEntry, string]>([
  ['request sent', entry('request_created'), 'Request sent'],
  ['a first quote', entry('quote_proposed', { price: '40.00' }), 'Quote: $40.00'],
  [
    'a revised quote with its reason',
    entry('quote_proposed', { revisedPrice: '1250.00', reason: 'A second leak' }),
    'New price: $1,250.00 · A second leak',
  ],
  ['an accepted price', entry('quote_accepted', { price: '40.00' }), 'Price accepted: $40.00'],
  ['a declined first quote', entry('quote_declined'), 'Price declined'],
  [
    'a declined revision',
    entry('quote_declined', { declinedPrice: '55.00' }),
    'New price declined: $55.00',
  ],
  [
    'a new requested time',
    entry('requested_start_changed', { from: AT, to: AT }),
    `Time changed to ${formatSlotStart(AT)}`,
  ],
  [
    'a new time that withdrew a quote',
    entry('requested_start_changed', { to: AT, quoteReset: true, previousPrice: '40.00' }),
    `Time changed to ${formatSlotStart(AT)} · quote withdrawn`,
  ],
  [
    'a new time with no quote out',
    entry('requested_start_changed', { to: AT, quoteReset: false }),
    `Time changed to ${formatSlotStart(AT)}`,
  ],
  [
    'a slot taken by another quote',
    entry('request_auto_rejected', { reason: 'SLOT_TAKEN' }),
    'Time taken by another quote',
  ],
  ['started', entry('request_started', { visitId: 'v1' }), 'Job started'],
  ['completed', entry('request_completed'), 'Job completed'],
  ['paid', entry('request_paid', { price: '40.00' }), 'Paid in cash: $40.00'],
  ['declined', entry('request_rejected'), 'Job declined'],
  [
    'a return visit declined as not about the earlier job',
    entry('request_rejected', { reason: 'not_related_to_my_work' }),
    'Job declined · not about the earlier job',
  ],
  [
    'a return visit declined with a note',
    entry('request_rejected', { reason: 'cannot_come', note: 'Away this week' }),
    "Job declined · couldn't come · Away this week",
  ],
  [
    'a return visit declined with Other',
    entry('request_rejected', { reason: 'other', note: 'Different socket' }),
    'Job declined · Different socket',
  ],
  [
    'a decline with an unknown reason',
    entry('request_rejected', { reason: 'too_far' }),
    'Job declined',
  ],
  ['cancelled, before reasons', entry('request_cancelled', { from: 'pending' }), 'Job cancelled'],
  [
    'cancelled with a reason and a note',
    entry('request_cancelled', { from: 'scheduled', reason: 'changed_plans', note: 'Moving' }),
    'Job cancelled · plans changed · Moving',
  ],
  [
    'a no-show',
    entry('request_cancelled', { from: 'scheduled', reason: 'customer_no_show' }),
    "Job cancelled · customer wasn't there",
  ],
  [
    'a late cancel, Other and its note',
    entry('request_cancelled', { reason: 'other', note: 'Burst pipe', late: true }),
    'Cancelled late · Burst pipe',
  ],
  [
    'an unknown reason is left out',
    entry('request_cancelled', { reason: 'weather' }),
    'Job cancelled',
  ],
  ['reviewed', entry('review_created', { reviewId: 'r1' }), 'Review left'],
  [
    'three before photos',
    entry('photos_added', { kind: 'before', count: 3 }),
    '3 before photos added',
  ],
  ['one extra photo', entry('photos_added', { kind: 'extra', count: 1 }), '1 photo added'],
  [
    'a follow-up visit',
    entry('visit_added', { scheduledStart: AT }),
    `Follow-up visit: ${formatSlotStart(AT)}`,
  ],
  [
    'a moved visit',
    entry('visit_rescheduled', { to: AT }),
    `Visit moved to ${formatSlotStart(AT)}`,
  ],
  [
    'a proposed time',
    entry('visit_reschedule_proposed', { proposedStart: AT }),
    `New time proposed: ${formatSlotStart(AT)}`,
  ],
  ['a declined time', entry('visit_reschedule_declined'), 'New time declined'],
  ['a withdrawn time', entry('visit_reschedule_withdrawn'), 'New time withdrawn'],
  [
    'parts',
    entry('request_items_updated', { added: 1, updated: 0, removed: 0 }),
    'Parts list updated',
  ],
  [
    'a request the server expired',
    { ...entry('request_expired'), actor: null },
    'Expired: the requested time passed with no booking',
  ],
  ['an unknown type', entry('something_new', { anything: true }), 'Job updated'],
  // A missing or malformed value is left out.
  ['a quote with no price', entry('quote_proposed'), 'Quote sent'],
  ['a malformed price', entry('request_paid', { price: '40' }), 'Paid in cash'],
  ['a malformed time', entry('visit_rescheduled', { to: 'tomorrow' }), 'Visit moved'],
  ['a count that is not a number', entry('photos_added', { count: '3' }), 'Photos added'],
])('%s', (_, e, expected) => {
  expect(textOf(e)).toBe(expected);
});

test('who: you, the other party, or nobody once the account is gone', () => {
  const mine = { ...entry('quote_accepted'), actor: 'customer' as const };
  const theirs = entry('quote_proposed');
  const gone = { ...entry('request_cancelled'), actor: null };

  expect(eventLine(mine, 'customer', 'Nour Khalil').who).toBe('You');
  expect(eventLine(theirs, 'customer', 'Nour Khalil').who).toBe('Nour Khalil');
  expect(eventLine(gone, 'customer', 'Nour Khalil').who).toBeNull();
});

test('an expiry by the server names nobody, and has its own mark', () => {
  const expired = { ...entry('request_expired'), actor: null };
  expect(eventLine(expired, 'provider', 'Rana Khoury').who).toBeNull();
  expect(timelineItems([expired], 'customer', 'Nour Khalil')[0].meta).not.toContain('·');
  expect(eventMark('request_expired')).toEqual({ icon: 'time-outline', tone: 'primary' });
});

test('a mark per event: green for a step forward, the bell for an unknown type', () => {
  expect(eventMark('request_paid')).toEqual({ icon: 'cash-outline', tone: 'secondary' });
  expect(eventMark('request_cancelled')).toEqual({ icon: 'ban-outline', tone: 'primary' });
  expect(eventMark('visit_teleported')).toEqual({ icon: 'notifications-outline', tone: 'primary' });
});

test.each<[string, EventEntry[], string]>([
  ['before the timeline loads', [], 'Nour Khalil declined the return visit.'],
  [
    'with a reason',
    [entry('request_rejected', { reason: 'not_related_to_my_work' })],
    'Nour Khalil declined the return visit: not about the earlier job.',
  ],
  [
    'with a reason and a note',
    [entry('request_rejected', { reason: 'cannot_come', note: 'Away this week' })],
    "Nour Khalil declined the return visit: couldn't come. Their note: Away this week",
  ],
  [
    'with Other',
    [entry('request_created'), entry('request_rejected', { reason: 'other', note: 'Not mine' })],
    'Nour Khalil declined the return visit. Their note: Not mine',
  ],
])('a declined return visit, %s', (_name, entries, expected) => {
  expect(declinedReturnLine('Nour Khalil', entries)).toBe(expected);
});

test('timeline items say what happened, then who and when', () => {
  const gone = { ...entry('request_cancelled'), id: 'e2', actor: null };
  const items = timelineItems([entry('request_started'), gone], 'customer', 'Nour Khalil');
  const when = formatSlotStart('2026-11-07T10:15:00.000');

  expect(items).toEqual([
    { key: 'e1', text: 'Job started', meta: `Nour Khalil · ${when}` },
    { key: 'e2', text: 'Job cancelled', meta: when },
  ]);
});
