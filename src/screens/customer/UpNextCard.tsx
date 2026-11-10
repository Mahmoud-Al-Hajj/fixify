import { StyleSheet, View } from 'react-native';

import type { ListedRequest } from '@/api/requests';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { MetaRow } from '@/components/ui/MetaRow';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatTime } from '@/lib/dateTime';
import { REQUEST_ACTOR_ROLE, REQUEST_STATUS } from '@/lib/enums';
import { jobStatusView, yourTurnAction } from '@/lib/jobStatus';
import { theme } from '@/theme/theme';

const ROLE = REQUEST_ACTOR_ROLE.CUSTOMER;

export interface UpNextCardProps {
  // JobsStore.upNext.
  job: ListedRequest;
  // Opens the job.
  onPress: (jobId: string) => void;
}

// The one job the customer's Home leads with, in place of the banner. A job
// that waits on them is solid brand blue and names the move, as the next-step
// card does (V2b). Any other is the white "Upcoming Task" card of "Home
// (1).png" (node 32:5579): a blue label, the job, and its next visit's day
// and time, or the time asked for while no visit exists.
export function UpNextCard({ job, onPress }: UpNextCardProps) {
  const title = `${job.categoryName} with ${job.otherPartyName}`;
  const action = yourTurnAction(job, ROLE);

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
            <Typography variant="heading7Bold" color="text.inverse">
              {title}
            </Typography>
            <Typography variant="captionL" color="text.inverse">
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
      : jobStatusView(job.status, job.priceStatus, ROLE).label;
  const start = job.nextVisit?.scheduledStart ?? job.requestedStart;
  const spokenTime = start === null ? '' : `, ${formatDay(start)} at ${formatTime(start)}`;

  return (
    <Card
      variant="flat"
      onPress={() => onPress(job.id)}
      accessibilityLabel={`${label}: ${title}${spokenTime}. Open job`}>
      <View style={styles.row}>
        <View style={styles.details}>
          <View style={styles.label}>
            <Icon name="clipboard-outline" size="sm" color="primary.default" />
            <Typography variant="captionL" color="primary.default">
              {label}
            </Typography>
          </View>
          <Typography variant="heading7Bold" color="text.heading">
            {title}
          </Typography>
          {start !== null ? (
            <View style={styles.time}>
              <MetaRow icon="calendar-outline" text={formatDay(start)} />
              <MetaRow icon="time-outline" text={formatTime(start)} />
            </View>
          ) : null}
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
