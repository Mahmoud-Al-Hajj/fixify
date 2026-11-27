import { StyleSheet, View } from 'react-native';

import type { RequestVisit } from '@/api/requests';
import { Link } from '@/components/ui/Link';
import { MetaRow } from '@/components/ui/MetaRow';
import { Notice } from '@/components/ui/Notice';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatTimeRange } from '@/lib/dateTime';
import { RUNNING_LATE, visitStatusLabel } from '@/lib/jobStatus';
import { theme } from '@/theme/theme';

import { DetailRow } from './DetailRow';

export interface VisitRowsProps {
  visits: RequestVisit[];
  // The visit shown big, from the store; null when none is open.
  next: RequestVisit | null;
  // The next visit is running late: its status reads so, in warning colours.
  late: boolean;
  // Given only while the next visit can go in the phone's calendar.
  onAddToCalendar?: () => void;
  calendarError?: string | null;
}

// The visits on both sides' job screens. The next one leads: its day big, the
// time range under it, its status on the right, then Add to calendar when
// given, with a note that a moved visit isn't changed there. Every other
// visit is one row, when on the left and its status on the right, in the
// server's order. The section around them belongs to each screen.
export function VisitRows({ visits, next, late, onAddToCalendar, calendarError }: VisitRowsProps) {
  return (
    <>
      {next !== null ? (
        // Read as one item, not three stops.
        <View
          style={styles.next}
          accessible
          accessibilityLabel={`${formatDay(next.scheduledStart)}, ${formatTimeRange(next.scheduledStart, next.scheduledEnd)}: ${late ? RUNNING_LATE : visitStatusLabel(next.status)}`}>
          <View style={styles.when}>
            <Typography variant="title" color="text.heading">
              {formatDay(next.scheduledStart)}
            </Typography>
            <Typography variant="label" color="text.heading">
              {formatTimeRange(next.scheduledStart, next.scheduledEnd)}
            </Typography>
          </View>
          {late ? (
            <MetaRow icon="hourglass-outline" text={RUNNING_LATE} color="warning" />
          ) : (
            <Typography variant="body" color="text.heading" align="right">
              {visitStatusLabel(next.status)}
            </Typography>
          )}
        </View>
      ) : null}
      {next !== null && onAddToCalendar !== undefined ? (
        // The app can't edit the event it hands over, so the note says so
        // before it's added.
        <View style={styles.calendar}>
          <Link
            label="Add to calendar"
            accessibilityLabel={`Add the visit on ${formatDay(next.scheduledStart)} to your calendar`}
            onPress={onAddToCalendar}
          />
          <Typography variant="bodySmall" color="textMuted.default">
            If this visit moves, change it in your calendar too.
          </Typography>
        </View>
      ) : null}
      {calendarError ? <Notice message={calendarError} /> : null}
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
  calendar: {
    gap: theme.spacing.xs,
  },
});
