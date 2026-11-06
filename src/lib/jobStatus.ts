import {
  PRICE_STATUS,
  REQUEST_ACTOR_ROLE,
  REQUEST_STATUS,
  VISIT_STATUS,
  type PriceStatus,
  type RequestActorRole,
  type RequestStatus,
  type VisitStatus,
} from '@/lib/enums';
import type { ColorPath } from '@/theme/types';

// The one place a job's status becomes words and a color, worded for the
// side looking at it. The quote has its own state, so a pending or
// in-progress job reads differently while a price waits; there is no
// "quoted" status. A request doesn't say who cancelled it, so neither does
// the label.

export interface JobStatusView {
  label: string;
  color: ColorPath;
}

// Still moving, finished, or ended without being done.
const ACTIVE: ColorPath = 'secondary.dark';
const COMPLETED: ColorPath = 'primary.default';
const ENDED: ColorPath = 'textMuted.default';

function pendingLabel(priceStatus: PriceStatus, forCustomer: boolean): string {
  if (priceStatus === PRICE_STATUS.PROPOSED) return forCustomer ? 'Quote to review' : 'Quote sent';
  if (forCustomer) return 'Waiting for a quote';
  return priceStatus === PRICE_STATUS.DECLINED ? 'Quote declined' : 'New request';
}

export function jobStatusView(
  status: RequestStatus,
  priceStatus: PriceStatus,
  role: RequestActorRole,
): JobStatusView {
  const forCustomer = role === REQUEST_ACTOR_ROLE.CUSTOMER;
  switch (status) {
    case REQUEST_STATUS.PENDING:
      return { label: pendingLabel(priceStatus, forCustomer), color: ACTIVE };
    case REQUEST_STATUS.SCHEDULED:
      return { label: 'Booked', color: ACTIVE };
    case REQUEST_STATUS.IN_PROGRESS:
      if (priceStatus !== PRICE_STATUS.PROPOSED) return { label: 'In progress', color: ACTIVE };
      return { label: forCustomer ? 'New price to review' : 'New price sent', color: ACTIVE };
    case REQUEST_STATUS.COMPLETED:
      return { label: 'Completed', color: COMPLETED };
    case REQUEST_STATUS.REJECTED:
      return { label: forCustomer ? 'Declined by the provider' : 'You declined', color: ENDED };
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
