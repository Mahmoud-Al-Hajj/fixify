import type { ReactNode } from 'react';

import { PhotoCompare } from '@/components/ui/PhotoCompare';
import type { PhotoSource } from '@/components/ui/PhotoViewer';
import { Section } from '@/components/ui/Section';
import { formatDate } from '@/lib/dateTime';
import type { JobRecord } from '@/lib/jobStatus';
import { formatPrice } from '@/lib/price';
import { DetailRow } from '@/screens/shared/pieces/DetailRow';

export interface JobRecordCardProps {
  record: JobRecord;
  // The first before and newest after photo, once both exist.
  compare: { before: PhotoSource; after: PhotoSource } | null;
  // The review: a line saying it's done, or the way to leave one.
  children?: ReactNode;
}

// A job done and paid, in one card where the next step was: when, how many
// visits, the agreed price, the cash payment, the before and after. On both
// sides' job screens; the quote or price card below keeps the breakdown.
export function JobRecordCard({ record, compare, children }: JobRecordCardProps) {
  return (
    <Section title="Job record" variant="card">
      <DetailRow label="Done" value={formatDate(record.completedAt)} />
      <DetailRow label="Visits" value={String(record.visitCount)} />
      <DetailRow label="Agreed price" value={formatPrice(record.price)} />
      {record.paidAt !== null ? (
        <DetailRow label="Paid in cash" value={formatDate(record.paidAt)} />
      ) : null}
      {compare !== null ? (
        <PhotoCompare
          before={compare.before}
          after={compare.after}
          accessibilityLabel="Before and after photos"
        />
      ) : null}
      {children}
    </Section>
  );
}
