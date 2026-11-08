import type { RequestVisit } from '@/api/requests';
import { formatDay, formatTimeRange } from '@/lib/dateTime';
import { visitStatusLabel } from '@/lib/jobStatus';

import { DetailRow } from './DetailRow';

export interface VisitRowsProps {
  visits: RequestVisit[];
}

// One row per visit on both sides' job screens: when on the left, its status
// on the right. The section around the rows belongs to each screen.
export function VisitRows({ visits }: VisitRowsProps) {
  return (
    <>
      {visits.map((visit) => (
        <DetailRow
          key={visit.id}
          label={`${formatDay(visit.scheduledStart)}, ${formatTimeRange(visit.scheduledStart, visit.scheduledEnd)}`}
          value={visitStatusLabel(visit.status)}
        />
      ))}
    </>
  );
}
