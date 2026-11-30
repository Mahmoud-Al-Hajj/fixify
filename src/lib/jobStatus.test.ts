import { expect, test } from '@jest/globals';

import { formatDay, formatTime, formatTimeRange } from '@/lib/dateTime';
import type { PriceStatus, RequestActorRole, RequestStatus, VisitStatus } from '@/lib/enums';

import {
  bookedWindow,
  ENDED,
  EXPIRED,
  hasExpired,
  isLongRunning,
  isMissedVisit,
  isOpenVisit,
  isRunningLate,
  isYourTurn,
  JOB_STEPS,
  MISSED_VISIT,
  RUNNING_LATE,
  visitSlip,
  jobRecord,
  jobStep,
  jobStatusView,
  jobTitle,
  proposalLine,
  shownStart,
  visitProposal,
  visitStatusLabel,
  waitsOnYou,
  yourTurnAction,
  type YourTurnJob,
} from './jobStatus';

test.each<[string, string | null, string | null, string | null]>([
  [
    'the next visit',
    '2026-11-18T10:00:00.000',
    '2026-11-17T09:00:00.000',
    '2026-11-18T10:00:00.000',
  ],
  ['the time asked for', null, '2026-11-17T09:00:00.000', '2026-11-17T09:00:00.000'],
  ['nothing', null, null, null],
])('a job in a list shows %s', (_name, visitStart, requestedStart, expected) => {
  const nextVisit = visitStart === null ? null : { scheduledStart: visitStart };
  expect(shownStart({ nextVisit, requestedStart })).toBe(expected);
});

test('a job card names the trade and the other party', () => {
  expect(jobTitle({ categoryName: 'Plumbing', otherPartyName: 'Nour Haddad' })).toBe(
    'Plumbing with Nour Haddad',
  );
});

test.each<[VisitStatus, string]>([
  ['scheduled', 'Scheduled'],
  ['en_route', 'On the way'],
  ['in_progress', 'In progress'],
  ['done', 'Done'],
  ['cancelled', 'Cancelled'],
])('a %s visit reads "%s"', (status, label) => {
  expect(visitStatusLabel(status)).toBe(label);
});

test.each<[VisitStatus, boolean]>([
  ['scheduled', true],
  ['en_route', true],
  ['in_progress', true],
  ['done', false],
  ['cancelled', false],
])('a %s visit is open: %s', (status, expected) => {
  expect(isOpenVisit(status)).toBe(expected);
});

test.each<[RequestStatus, PriceStatus, string, string]>([
  ['pending', 'none', 'Waiting for a quote', 'secondary.ink'],
  ['pending', 'declined', 'Waiting for a quote', 'secondary.ink'],
  ['pending', 'proposed', 'Quote to review', 'text.inverse'],
  ['scheduled', 'accepted', 'Booked', 'secondary.ink'],
  ['in_progress', 'accepted', 'In progress', 'secondary.ink'],
  ['in_progress', 'proposed', 'New price to review', 'text.inverse'],
  ['completed', 'accepted', 'Completed', 'primary.default'],
  ['rejected', 'none', 'Declined by the provider', 'textMuted.default'],
  ['cancelled', 'accepted', 'Cancelled', 'textMuted.default'],
])('for the customer, %s with a %s quote reads "%s"', (status, priceStatus, label, color) => {
  expect(jobStatusView(status, priceStatus, 'customer', null)).toMatchObject({ label, color });
});

test.each<[RequestStatus, PriceStatus, string, string]>([
  ['pending', 'none', 'New request', 'text.inverse'],
  ['pending', 'declined', 'Quote declined', 'text.inverse'],
  ['pending', 'proposed', 'Quote sent', 'secondary.ink'],
  ['scheduled', 'accepted', 'Booked', 'secondary.ink'],
  ['in_progress', 'accepted', 'In progress', 'secondary.ink'],
  ['in_progress', 'proposed', 'New price sent', 'secondary.ink'],
  ['completed', 'accepted', 'Completed', 'primary.default'],
  ['rejected', 'none', 'You declined', 'textMuted.default'],
  ['cancelled', 'accepted', 'Cancelled', 'textMuted.default'],
])('for the provider, %s with a %s quote reads "%s"', (status, priceStatus, label, color) => {
  expect(jobStatusView(status, priceStatus, 'provider', null)).toMatchObject({ label, color });
});

test.each<[RequestActorRole]>([['customer'], ['provider']])(
  'for the %s, a job whose time went to another quote reads "Time taken" in the ended grey',
  (role) => {
    expect(jobStatusView('rejected', 'none', role, 'SLOT_TAKEN')).toEqual({
      label: 'Time taken',
      ...ENDED,
    });
  },
);

test.each<[RequestStatus, string]>([
  ['pending', 'secondary.tint'],
  ['scheduled', 'secondary.tint'],
  ['in_progress', 'secondary.tint'],
  ['completed', 'primary.tint'],
  ['rejected', 'surface.subtle'],
  ['cancelled', 'surface.subtle'],
])('a %s band is filled with %s', (status, background) => {
  expect(jobStatusView(status, 'accepted', 'customer', null).background).toBe(background);
});

test('a your-turn band is filled with primary.default', () => {
  expect(jobStatusView('pending', 'proposed', 'customer', null).background).toBe('primary.default');
  expect(jobStatusView('pending', 'none', 'provider', null).background).toBe('primary.default');
});

const STATUSES: RequestStatus[] = [
  'pending',
  'scheduled',
  'in_progress',
  'completed',
  'rejected',
  'cancelled',
];
const PRICE_STATUSES: PriceStatus[] = ['none', 'proposed', 'accepted', 'declined'];
const EVERY_PAIR = STATUSES.flatMap((status) =>
  PRICE_STATUSES.map((priceStatus) => [status, priceStatus] as const),
);

test.each(EVERY_PAIR)(
  "for the customer, %s with a %s quote is their turn only when there's a price to answer",
  (status, priceStatus) => {
    const expected =
      priceStatus === 'proposed' && (status === 'pending' || status === 'in_progress');
    expect(isYourTurn(status, priceStatus, 'customer')).toBe(expected);
  },
);

test.each(EVERY_PAIR)(
  'for the provider, %s with a %s quote is their turn only on a pending job without a quote out',
  (status, priceStatus) => {
    const expected = status === 'pending' && priceStatus !== 'proposed';
    expect(isYourTurn(status, priceStatus, 'provider')).toBe(expected);
  },
);

const quoted: YourTurnJob = {
  status: 'pending',
  priceStatus: 'proposed',
  price: '40.00',
  revisedPrice: null,
  nextVisit: null,
};
const repriced: YourTurnJob = { ...quoted, status: 'in_progress', revisedPrice: '55.00' };

const NEW_START = '2026-11-20T10:00:00.000';
const newTime = `${formatDay(NEW_START)}, ${formatTime(NEW_START)}`;
// A booked job whose next visit has a new time from `by`.
function proposedBy(by: RequestActorRole, overrides: Partial<YourTurnJob> = {}): YourTurnJob {
  return {
    ...quoted,
    status: 'scheduled',
    priceStatus: 'accepted',
    nextVisit: { status: 'scheduled', proposedStart: NEW_START, proposedBy: by },
    ...overrides,
  };
}

test.each<[string, YourTurnJob, RequestActorRole, string | null, boolean]>([
  [
    "the provider's new time, for the customer",
    proposedBy('provider'),
    'customer',
    `Review the new time: ${newTime}`,
    true,
  ],
  [
    "the customer's new time, for the provider",
    proposedBy('customer'),
    'provider',
    `Review the new time: ${newTime}`,
    true,
  ],
  ['your own new time', proposedBy('customer'), 'customer', null, false],
  [
    'a new time on a visit under way',
    proposedBy('provider', {
      status: 'in_progress',
      nextVisit: { status: 'in_progress', proposedStart: NEW_START, proposedBy: 'provider' },
    }),
    'customer',
    null,
    false,
  ],
  [
    'a new time on a cancelled job',
    proposedBy('provider', { status: 'cancelled' }),
    'customer',
    null,
    false,
  ],
  [
    'a new price and a new time, the price first',
    proposedBy('provider', {
      status: 'in_progress',
      priceStatus: 'proposed',
      revisedPrice: '55.00',
    }),
    'customer',
    'Review the new price of $55.00',
    true,
  ],
])('%s', (_name, job, role, action, waits) => {
  expect(yourTurnAction(job, role)).toBe(action);
  expect(waitsOnYou(job, role)).toBe(waits);
});

test.each<[string, YourTurnJob, RequestActorRole, string | null]>([
  ['a quote to review', quoted, 'customer', 'Review the quote of $40.00'],
  ['a quote without a price', { ...quoted, price: null }, 'customer', 'Review the quote'],
  ['a free quote', { ...quoted, price: '0.00' }, 'customer', 'Review the free quote'],
  [
    'a free new price',
    { ...repriced, revisedPrice: '0.00' },
    'customer',
    'Review the new price: free',
  ],
  ['a new price to review', repriced, 'customer', 'Review the new price of $55.00'],
  [
    'a new price without an amount',
    { ...repriced, revisedPrice: null },
    'customer',
    'Review the new price',
  ],
  ['a new request', { ...quoted, priceStatus: 'none', price: null }, 'provider', 'Send a quote'],
  ['a declined quote', { ...quoted, priceStatus: 'declined' }, 'provider', 'Send a new quote'],
  ['a quote the provider sent', quoted, 'provider', null],
  ['a request the customer waits on', { ...quoted, priceStatus: 'none' }, 'customer', null],
  ['a booked job', { ...quoted, status: 'scheduled', priceStatus: 'accepted' }, 'customer', null],
])('the action line for %s', (_name, job, role, expected) => {
  expect(yourTurnAction(job, role)).toBe(expected);
});

test('a proposal is mine to withdraw or theirs to answer, by the side looking', () => {
  const byCustomer = {
    proposedStart: '2026-11-20T10:00:00.000',
    proposedBy: 'customer' as const,
  };
  expect(visitProposal(byCustomer, 'customer')).toEqual({
    start: '2026-11-20T10:00:00.000',
    isMine: true,
  });
  expect(visitProposal(byCustomer, 'provider')).toEqual({
    start: '2026-11-20T10:00:00.000',
    isMine: false,
  });
  expect(visitProposal({ proposedStart: null, proposedBy: null }, 'customer')).toBeNull();
});

test('the proposal line names the time unshifted, worded for whose move it is', () => {
  const start = '2026-11-20T10:00:00.000';
  const when = `${formatDay(start)}, ${formatTime(start)}`;
  expect(proposalLine({ start, isMine: true }, 'Rana Khoury', false)).toBe(
    `You proposed ${when}. Waiting for Rana Khoury to answer.`,
  );
  expect(proposalLine({ start, isMine: false }, 'Rana Khoury', false)).toBe(
    `Rana Khoury proposed a new time: ${when}.`,
  );
  expect(formatTime(start)).toMatch(/10[:.]00/);
});

// A visit booked 20 Nov 10:00–11:00 in Beirut (08:00–09:00 UTC).
const booked = {
  scheduledStart: '2026-11-20T10:00:00.000',
  scheduledEnd: '2026-11-20T11:00:00.000',
};

test.each<[string, VisitStatus, number, boolean]>([
  ['booked, 14 minutes past its start', 'scheduled', 14, false],
  ['booked, 15 minutes past its start', 'scheduled', 15, true],
  ['booked, a minute before its end', 'scheduled', 59, true],
  ['booked, at its end', 'scheduled', 60, false],
  ['under way', 'in_progress', 30, false],
  ['done', 'done', 30, false],
  ['cancelled', 'cancelled', 30, false],
])('a visit %s is running late: %p', (_name, status, minutes, expected) => {
  const now = new Date(Date.UTC(2026, 10, 20, 8, minutes));
  expect(isRunningLate({ status, ...booked }, now)).toBe(expected);
});

test.each<[string, VisitStatus, number, boolean]>([
  ['booked, a minute before its end', 'scheduled', 59, false],
  ['booked, at its end', 'scheduled', 60, true],
  ['booked, four days on', 'scheduled', 4 * 24 * 60, true],
  ['under way past its end', 'in_progress', 120, false],
  ['done', 'done', 120, false],
  ['cancelled', 'cancelled', 120, false],
])('a visit %s is missed: %p', (_name, status, minutes, expected) => {
  const now = new Date(Date.UTC(2026, 10, 20, 8, minutes));
  expect(isMissedVisit({ status, ...booked }, now)).toBe(expected);
});

test('no visit is never missed', () => {
  expect(isMissedVisit(null, new Date(Date.UTC(2026, 10, 22, 8, 0)))).toBe(false);
});

test.each<[string, VisitStatus, number, string | null]>([
  ['on time', 'scheduled', 14, null],
  ['late', 'scheduled', 15, RUNNING_LATE],
  ['missed', 'scheduled', 60, MISSED_VISIT],
  ['under way', 'in_progress', 60, null],
])('a visit %s slips as %p', (_name, status, minutes, expected) => {
  const now = new Date(Date.UTC(2026, 10, 20, 8, minutes));
  expect(visitSlip({ status, ...booked }, now)).toBe(expected);
  expect(visitSlip(null, now)).toBeNull();
});

test('a missed visit is named with its day and its whole window', () => {
  expect(bookedWindow(booked)).toBe(
    `${formatDay(booked.scheduledStart)}, ${formatTimeRange(booked.scheduledStart, booked.scheduledEnd)}`,
  );
});

test.each<[string, VisitStatus, string | null, number, boolean]>([
  ['under way 23 h 59 min', 'in_progress', '2026-11-20T10:00:00.000', 23 * 60 + 59, false],
  ['under way 24 h', 'in_progress', '2026-11-20T10:00:00.000', 24 * 60, true],
  ['under way, no start time', 'in_progress', null, 48 * 60, false],
  ['booked', 'scheduled', '2026-11-20T10:00:00.000', 48 * 60, false],
  ['done', 'done', '2026-11-20T10:00:00.000', 48 * 60, false],
])('a visit %s is long-running: %p', (_name, status, actualStart, minutes, expected) => {
  // 20 Nov 10:00 in Beirut is 08:00 UTC.
  const now = new Date(Date.UTC(2026, 10, 20, 8, minutes));
  expect(isLongRunning({ status, actualStart }, now)).toBe(expected);
});

test('no visit is never long-running', () => {
  expect(isLongRunning(null, new Date(Date.UTC(2026, 10, 22, 8, 0)))).toBe(false);
});

test('no visit is never late', () => {
  expect(isRunningLate(null, new Date(Date.UTC(2026, 10, 20, 9, 0)))).toBe(false);
});

test('a passed proposal says so, worded for whose it is', () => {
  const start = '2026-11-20T10:00:00.000';
  expect(proposalLine({ start, isMine: true }, 'Rana Khoury', true)).toBe(
    'The time you proposed has passed.',
  );
  expect(proposalLine({ start, isMine: false }, 'Rana Khoury', true)).toBe(
    'The time Rana Khoury proposed has passed.',
  );
});

test.each<[RequestStatus, number | null]>([
  ['pending', 0],
  ['scheduled', 1],
  ['in_progress', 2],
  ['completed', JOB_STEPS.length],
  ['rejected', null],
  ['cancelled', null],
])('a %s job is at step %p', (status, step) => {
  expect(jobStep(status)).toBe(step);
});

const DONE = '2026-11-18T16:30:00.000';
const PAID = '2026-11-18T17:00:00.000';

test('a completed, paid job has a record with its dates, price and visit count', () => {
  const job = { status: 'completed' as const, completedAt: DONE, paidAt: PAID, visits: [1, 2] };
  expect(jobRecord(job, '45.00')).toEqual({
    completedAt: DONE,
    paidAt: PAID,
    price: '45.00',
    visitCount: 2,
  });
});

test('a completed free job has a record without a payment', () => {
  const job = { status: 'completed' as const, completedAt: DONE, paidAt: null, visits: [1] };
  expect(jobRecord(job, '0.00')).toEqual({
    completedAt: DONE,
    paidAt: null,
    price: '0.00',
    visitCount: 1,
  });
});

test.each<[string, RequestStatus, string | null, string | null, string | null]>([
  ['in progress', 'in_progress', null, null, '45.00'],
  ['free, still in progress', 'in_progress', null, null, '0.00'],
  ['completed, not yet paid', 'completed', DONE, null, '45.00'],
  ['completed without a completion date', 'completed', null, PAID, '45.00'],
  ['completed without a price', 'completed', DONE, PAID, null],
  ['cancelled, though paid', 'cancelled', null, PAID, '45.00'],
])('a job %s has no record', (_, status, completedAt, paidAt, price) => {
  expect(jobRecord({ status, completedAt, paidAt, visits: [] }, price)).toBeNull();
});

test.each<[string, RequestStatus, string[], boolean]>([
  ['cancelled, expiry last', 'cancelled', ['request_created', 'request_expired'], true],
  ['cancelled, a later event', 'cancelled', ['request_expired', 'photo_added'], true],
  ['cancelled by a person', 'cancelled', ['request_created', 'request_cancelled'], false],
  ['cancelled, no timeline yet', 'cancelled', [], false],
  ['not cancelled', 'pending', ['request_expired'], false],
])('hasExpired, %s', (_, status, types, expected) => {
  expect(
    hasExpired(
      status,
      types.map((type) => ({ type })),
    ),
  ).toBe(expected);
});

test('an expired job reads Expired in the ended grey', () => {
  expect(EXPIRED).toEqual({ label: 'Expired', ...ENDED });
});
