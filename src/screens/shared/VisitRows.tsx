import { StyleSheet, View } from 'react-native';

import type { RequestVisit } from '@/api/requests';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatTimeRange } from '@/lib/dateTime';
import { visitStatusLabel } from '@/lib/jobStatus';
import { theme } from '@/theme/theme';

import { DetailRow } from './DetailRow';

export interface VisitRowsProps {
  visits: RequestVisit[];
  // The visit shown big, from the store; null when none is open.
  next: RequestVisit | null;
}

// The visits on both sides' job screens. The next one leads: its day big, the
// time range under it, its status on the right. Every other visit is one row,
// when on the left and its status on the right, in the server's order. The
// section around them belongs to each screen.
export function VisitRows({ visits, next }: VisitRowsProps) {
  return (
    <>
      {next !== null ? (
        // Read as one item, not three stops.
        <View
          style={styles.next}
          accessible
          accessibilityLabel={`${formatDay(next.scheduledStart)}, ${formatTimeRange(next.scheduledStart, next.scheduledEnd)}: ${visitStatusLabel(next.status)}`}>
          <View style={styles.when}>
            <Typography variant="heading4" color="text.heading">
              {formatDay(next.scheduledStart)}
            </Typography>
            <Typography variant="bodyLMedium" color="text.secondary">
              {formatTimeRange(next.scheduledStart, next.scheduledEnd)}
            </Typography>
          </View>
          <Typography variant="bodyM" color="text.heading" align="right">
            {visitStatusLabel(next.status)}
          </Typography>
        </View>
      ) : null}
      {visits.map((visit) =>
        visit.id === next?.id ? null : (
          <DetailRow
            key={visit.id}
            label={`${formatDay(visit.scheduledStart)}, ${formatTimeRange(visit.scheduledStart, visit.scheduledEnd)}`}
            value={visitStatusLabel(visit.status)}
          />
        ),
      )}
    </>
  );
}

const styles = StyleSheet.create({
  next: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  when: {
    flexShrink: 1,
    gap: theme.spacing.xs,
  },
});
