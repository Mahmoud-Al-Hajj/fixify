import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ListedRequest } from '@/api/requests';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { IconBadge } from '@/components/ui/IconBadge';
import { StatusBand } from '@/components/ui/StatusBand';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatTime } from '@/lib/dateTime';
import type { RequestActorRole } from '@/lib/enums';
import { jobStatusView } from '@/lib/jobStatus';
import { tradeIcon } from '@/lib/tradeIcons';
import { theme } from '@/theme/theme';

export interface JobCardProps {
  job: ListedRequest;
  // Whose list it is: the status is worded for them, and the name shown is
  // the other party's.
  role: RequestActorRole;
  // Opens the job; without it the card can't be pressed.
  onPress?: (jobId: string) => void;
}

// One job in a customer's or a provider's list. Layout from "Scheduled
// appointments with tasker.png" (My Tasks cards): the trade's icon and name as
// the title, and the next visit's time, or the time asked for while no visit
// exists yet.
export const JobCard = memo(function JobCard({ job, role, onPress }: JobCardProps) {
  const status = jobStatusView(job.status, job.priceStatus, role);
  const start = job.nextVisit?.scheduledStart ?? job.requestedStart;

  const content = (
    <View style={styles.body}>
      <StatusBand label={status.label} color={status.color} background={status.background} />
      <View style={styles.main}>
        <IconBadge name={tradeIcon(job.categoryName)} tone="primary" />
        <View style={styles.details}>
          <Typography variant="heading7Bold" color="text.heading">
            {job.categoryName}
          </Typography>
          {start !== null ? (
            <>
              <View style={styles.row}>
                <Icon name="calendar-outline" size="sm" color="textMuted.subtle" />
                <Typography variant="caption" color="textMuted.default">
                  {formatDay(start)}
                </Typography>
              </View>
              <View style={styles.row}>
                <Icon name="time-outline" size="sm" color="textMuted.subtle" />
                <Typography variant="caption" color="textMuted.default">
                  {formatTime(start)}
                </Typography>
              </View>
            </>
          ) : null}
        </View>
        <View style={styles.provider}>
          <Avatar name={job.otherPartyName} size="md" />
          <Typography variant="caption" color="textMuted.default" numberOfLines={1}>
            {job.otherPartyName}
          </Typography>
        </View>
      </View>
    </View>
  );

  if (onPress === undefined) {
    return <Card variant="flat">{content}</Card>;
  }
  return (
    <Card
      variant="flat"
      onPress={() => onPress(job.id)}
      accessibilityLabel={`${job.categoryName} with ${job.otherPartyName}, ${status.label}${start !== null ? `, ${formatDay(start)} at ${formatTime(start)}` : ''}. Open job`}>
      {content}
    </Card>
  );
});

const styles = StyleSheet.create({
  body: {
    gap: theme.spacing.sm,
  },
  main: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  details: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  provider: {
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
});
