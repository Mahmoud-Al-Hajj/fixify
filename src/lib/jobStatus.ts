import { PRICE_STATUS, REQUEST_STATUS, type PriceStatus, type RequestStatus } from '@/lib/enums';
import type { ColorPath } from '@/theme/types';

// The one place a job's status becomes words and a color, for the customer.
// The quote has its own state, so a pending or in-progress job reads
// differently while a price waits on them; there is no "quoted" status.

export interface JobStatusView {
  label: string;
  color: ColorPath;
}

// Still moving, finished, or ended without being done.
const ACTIVE: ColorPath = 'secondary.dark';
const COMPLETED: ColorPath = 'primary.default';
const ENDED: ColorPath = 'textMuted.default';

export function jobStatusView(status: RequestStatus, priceStatus: PriceStatus): JobStatusView {
  const quoteWaiting = priceStatus === PRICE_STATUS.PROPOSED;
  switch (status) {
    case REQUEST_STATUS.PENDING:
      return { label: quoteWaiting ? 'Quote to review' : 'Waiting for a quote', color: ACTIVE };
    case REQUEST_STATUS.SCHEDULED:
      return { label: 'Booked', color: ACTIVE };
    case REQUEST_STATUS.IN_PROGRESS:
      return { label: quoteWaiting ? 'New price to review' : 'In progress', color: ACTIVE };
    case REQUEST_STATUS.COMPLETED:
      return { label: 'Completed', color: COMPLETED };
    case REQUEST_STATUS.REJECTED:
      return { label: 'Declined by the provider', color: ENDED };
    case REQUEST_STATUS.CANCELLED:
      return { label: 'Cancelled', color: ENDED };
  }
}
