import { expect, test } from '@jest/globals';

import type { PriceStatus, RequestStatus, VisitStatus } from '@/lib/enums';

import { isYourTurn, jobStatusView, visitStatusLabel } from './jobStatus';

test.each<[VisitStatus, string]>([
  ['scheduled', 'Scheduled'],
  ['en_route', 'On the way'],
  ['in_progress', 'In progress'],
  ['done', 'Done'],
  ['cancelled', 'Cancelled'],
])('a %s visit reads "%s"', (status, label) => {
  expect(visitStatusLabel(status)).toBe(label);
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
  expect(jobStatusView(status, priceStatus, 'customer')).toMatchObject({ label, color });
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
  expect(jobStatusView(status, priceStatus, 'provider')).toMatchObject({ label, color });
});

test.each<[RequestStatus, string]>([
  ['pending', 'secondary.tint'],
  ['scheduled', 'secondary.tint'],
  ['in_progress', 'secondary.tint'],
  ['completed', 'primary.tint'],
  ['rejected', 'surface.subtle'],
  ['cancelled', 'surface.subtle'],
])('a %s band is filled with %s', (status, background) => {
  expect(jobStatusView(status, 'accepted', 'customer').background).toBe(background);
});

test('a your-turn band is filled with primary.default', () => {
  expect(jobStatusView('pending', 'proposed', 'customer').background).toBe('primary.default');
  expect(jobStatusView('pending', 'none', 'provider').background).toBe('primary.default');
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
