import {
  PRICE_STATUS,
  REQUEST_STATUS,
  VISIT_STATUS,
  type PriceStatus,
  type RequestStatus,
  type VisitStatus,
} from '@/lib/enums';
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

// One visit's state, in the job's visit list.
const VISIT_LABELS: Record<VisitStatus, string> = {
  [VISIT_STATUS.SCHEDULED]: 'Scheduled',
  [VISIT_STATUS.EN_ROUTE]: 'On the way',
  [VISIT_STATUS.IN_PROGRESS]: 'In progress',
  [VISIT_STATUS.DONE]: 'Done',
  [VISIT_STATUS.CANCELLED]: 'Cancelled',
};

export function visitStatusLabel(status: VisitStatus): string {
  return VISIT_LABELS[status];
}
