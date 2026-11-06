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
  ['pending', 'none', 'Waiting for a quote', 'secondary.dark'],
  ['pending', 'declined', 'Waiting for a quote', 'secondary.dark'],
  ['pending', 'proposed', 'Quote to review', 'secondary.dark'],
  ['scheduled', 'accepted', 'Booked', 'secondary.dark'],
  ['in_progress', 'accepted', 'In progress', 'secondary.dark'],
  ['in_progress', 'proposed', 'New price to review', 'secondary.dark'],
  ['completed', 'accepted', 'Completed', 'primary.default'],
  ['rejected', 'none', 'Declined by the provider', 'textMuted.default'],
  ['cancelled', 'accepted', 'Cancelled', 'textMuted.default'],
])('for the customer, %s with a %s quote reads "%s"', (status, priceStatus, label, color) => {
  expect(jobStatusView(status, priceStatus, 'customer')).toMatchObject({ label, color });
});

test.each<[RequestStatus, PriceStatus, string, string]>([
  ['pending', 'none', 'New request', 'secondary.dark'],
  ['pending', 'declined', 'Quote declined', 'secondary.dark'],
  ['pending', 'proposed', 'Quote sent', 'secondary.dark'],
  ['scheduled', 'accepted', 'Booked', 'secondary.dark'],
  ['in_progress', 'accepted', 'In progress', 'secondary.dark'],
  ['in_progress', 'proposed', 'New price sent', 'secondary.dark'],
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
