import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ListedRequest } from '@/api/requests';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { IconBadge } from '@/components/ui/IconBadge';
import { MetaRow } from '@/components/ui/MetaRow';
import { StatusBand } from '@/components/ui/StatusBand';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatDayAtTime, formatTime } from '@/lib/dateTime';
import { REQUEST_ACTOR_ROLE, type RequestActorRole } from '@/lib/enums';
import { jobStatusView, jobTitle, shownStart, yourTurnAction } from '@/lib/jobStatus';
import { tradeIcon } from '@/lib/tradeIcons';
import { theme } from '@/theme/theme';

export interface JobCardProps {
  job: ListedRequest;
  // Whose list it is: the status is worded for them, and the name shown is
  // the other party's.
  role: RequestActorRole;
  // "Running late" or "Missed visit" for its next visit (JobsStore.slip), else null.
  slip: string | null;
  // Opens the job; without it the card can't be pressed.
  onPress?: (jobId: string) => void;
}

// The parts of the screen-reader label after the status, in reading order.
function spokenDetails(
  job: ListedRequest,
  role: RequestActorRole,
  start: string | null,
  slip: string | null,
): string {
  const parts: string[] = [];
  if (role === REQUEST_ACTOR_ROLE.CUSTOMER) parts.push(job.description);
  if (start !== null) parts.push(formatDayAtTime(start));
  if (slip !== null) parts.push(slip);
  if (role === REQUEST_ACTOR_ROLE.PROVIDER) {
    parts.push(job.addressText);
    if (job.isUrgent) parts.push('Urgent');
    if (job.returnOf !== null) parts.push('Return visit');
  }
  return parts.map((part) => `, ${part}`).join('');
}

// One job in a customer's or a provider's list. Layout from "Scheduled
// appointments with tasker.png" (My Tasks cards): the trade's icon and name as
// the title, and the next visit's time, or the time asked for while no visit
// exists yet. What tells jobs apart differs by side: the customer sees their
// own description (two Electrician jobs read alike otherwise); the provider
// sees where the job is, whether it is urgent and whether it is a return
// visit. A job that waits on this
// side ends with its one next move in brand blue; the whole card opens it.
export const JobCard = memo(function JobCard({ job, role, slip, onPress }: JobCardProps) {
  const status = jobStatusView(job.status, job.priceStatus, role, job.rejectReason);
  const action = yourTurnAction(job, role);
  const start = shownStart(job);
  const isProvider = role === REQUEST_ACTOR_ROLE.PROVIDER;

  const content = (
    <View style={styles.body}>
      <StatusBand label={status.label} color={status.color} background={status.background} />
      <View style={styles.main}>
        <IconBadge name={tradeIcon(job.categoryName)} tone="primary" />
        <View style={styles.details}>
          <Typography variant="label" color="text.heading">
            {job.categoryName}
          </Typography>
          {isProvider ? null : (
            <Typography variant="bodySmall" color="textMuted.default" numberOfLines={1}>
              {job.description}
            </Typography>
          )}
          {start !== null ? (
            <>
              <MetaRow icon="calendar-outline" text={formatDay(start)} />
              <MetaRow icon="time-outline" text={formatTime(start)} />
            </>
          ) : null}
          {slip !== null ? <MetaRow icon="hourglass-outline" text={slip} color="warning" /> : null}
          {isProvider ? <MetaRow icon="location-outline" text={job.addressText} /> : null}
          {isProvider && job.isUrgent ? (
            <MetaRow icon="alert-circle-outline" text="Urgent" color="urgent" />
          ) : null}
          {isProvider && job.returnOf !== null ? (
            <MetaRow icon="return-up-back-outline" text="Return visit" />
          ) : null}
        </View>
        <View style={styles.provider}>
          <Avatar name={job.otherPartyName} size="md" />
          <Typography variant="bodySmall" color="textMuted.default" numberOfLines={1}>
            {job.otherPartyName}
          </Typography>
        </View>
      </View>
      {action !== null ? (
        <View style={styles.action}>
          <View style={styles.actionText}>
            <Typography variant="labelSmall" color="primary.default">
              {action}
            </Typography>
          </View>
          <Icon name="chevron-forward" size="sm" color="primary.default" />
        </View>
      ) : null}
    </View>
  );

  if (onPress === undefined) {
    return (
      <Card variant="flat" entering="none">
        {content}
      </Card>
    );
  }
  return (
    <Card
      variant="flat"
      entering="none"
      onPress={() => onPress(job.id)}
      accessibilityLabel={`${jobTitle(job)}, ${status.label}${spokenDetails(job, role, start, slip)}. ${action ?? 'Open job'}`}>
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
  provider: {
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  actionText: {
    flex: 1,
  },
});
