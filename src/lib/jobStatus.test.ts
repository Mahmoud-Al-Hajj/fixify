import { expect, test } from '@jest/globals';

import type { PriceStatus, RequestStatus, VisitStatus } from '@/lib/enums';

import { jobStatusView, visitStatusLabel } from './jobStatus';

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
  ['pending', 'proposed', 'Quote to review', 'secondary.ink'],
  ['scheduled', 'accepted', 'Booked', 'secondary.ink'],
  ['in_progress', 'accepted', 'In progress', 'secondary.ink'],
  ['in_progress', 'proposed', 'New price to review', 'secondary.ink'],
  ['completed', 'accepted', 'Completed', 'primary.default'],
  ['rejected', 'none', 'Declined by the provider', 'textMuted.default'],
  ['cancelled', 'accepted', 'Cancelled', 'textMuted.default'],
])('for the customer, %s with a %s quote reads "%s"', (status, priceStatus, label, color) => {
  expect(jobStatusView(status, priceStatus, 'customer')).toMatchObject({ label, color });
});

test.each<[RequestStatus, PriceStatus, string, string]>([
  ['pending', 'none', 'New request', 'secondary.ink'],
  ['pending', 'declined', 'Quote declined', 'secondary.ink'],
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
