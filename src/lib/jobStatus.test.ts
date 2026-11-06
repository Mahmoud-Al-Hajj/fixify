import { expect, test } from '@jest/globals';

import type { PriceStatus, RequestStatus } from '@/lib/enums';

import { jobStatusView } from './jobStatus';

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
])('%s with a %s quote reads "%s"', (status, priceStatus, label, color) => {
  expect(jobStatusView(status, priceStatus)).toEqual({ label, color });
});
