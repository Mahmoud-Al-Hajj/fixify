import { StyleSheet, View } from 'react-native';

import type { ListedRequest } from '@/api/requests';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { MetaRow } from '@/components/ui/MetaRow';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatDayAtTime, formatTime } from '@/lib/dateTime';
import { REQUEST_STATUS, type RequestActorRole } from '@/lib/enums';
import { jobStatusView, jobTitle, shownStart, yourTurnAction } from '@/lib/jobStatus';
import { theme } from '@/theme/theme';

export interface UpNextCardProps {
  // The customer's JobsStore.upNext, or the provider's nextVisitOn().
  job: ListedRequest;
  role: RequestActorRole;
  // "Running late" or "Missed visit" for its next visit (JobsStore.slip), else
  // null. Shown on the white card only: the warning ink can't be read on
  // brand blue.
  slip: string | null;
  // Opens the job.
  onPress: (jobId: string) => void;
}

// The one job a Home leads with: the customer's, above the banner; the
// provider's next visit today, above their tabs. A job that
// waits on the user is solid brand blue and names the move, as the next-step
// card does. Any other is the white "Upcoming Task" card of "Home
// (1).png" (node 32:5579): a blue label, the job, and its next visit's day
// and time, or the time asked for while no visit exists.
export function UpNextCard({ job, role, slip, onPress }: UpNextCardProps) {
  const title = jobTitle(job);
  const action = yourTurnAction(job, role);

  if (action !== null) {
    return (
      <Card
        variant="filled"
        onPress={() => onPress(job.id)}
        accessibilityLabel={`Needs you: ${title}. ${action}`}>
        <View style={styles.row}>
          <View style={styles.details}>
            <Typography variant="overline" color="text.inverse">
              Needs you
            </Typography>
            <Typography variant="label" color="text.inverse">
              {title}
            </Typography>
            <Typography variant="labelSmall" color="text.inverse">
              {action}
            </Typography>
          </View>
          <Icon name="chevron-forward" size="sm" color="text.inverse" />
        </View>
      </Card>
    );
  }

  const label =
    job.status === REQUEST_STATUS.SCHEDULED
      ? 'Up next'
      : jobStatusView(job.status, job.priceStatus, role, job.rejectReason).label;
  const start = shownStart(job);
  const spokenTime = start === null ? '' : `, ${formatDayAtTime(start)}`;
  const spokenLate = slip === null ? '' : `, ${slip}`;

  return (
    <Card
      variant="flat"
      onPress={() => onPress(job.id)}
      accessibilityLabel={`${label}: ${title}${spokenTime}${spokenLate}. Open job`}>
      <View style={styles.row}>
        <View style={styles.details}>
          <View style={styles.label}>
            <Icon name="clipboard-outline" size="sm" color="primary.default" />
            <Typography variant="labelSmall" color="primary.default">
              {label}
            </Typography>
          </View>
          <Typography variant="label" color="text.heading">
            {title}
          </Typography>
          {start !== null ? (
            <View style={styles.time}>
              <MetaRow icon="calendar-outline" text={formatDay(start)} />
              <MetaRow icon="time-outline" text={formatTime(start)} />
            </View>
          ) : null}
          {slip !== null ? <MetaRow icon="hourglass-outline" text={slip} color="warning" /> : null}
        </View>
        <Icon name="chevron-forward" size="sm" color="textMuted.subtle" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  details: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  // Wraps rather than overflowing at a large font scale.
  time: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: theme.spacing.sm,
    rowGap: theme.spacing.xs,
  },
});
