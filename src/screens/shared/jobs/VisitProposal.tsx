import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Link } from '@/components/ui/Link';
import { Notice } from '@/components/ui/Notice';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatTime } from '@/lib/dateTime';
import type { VisitProposal as Proposal } from '@/lib/jobStatus';
import type { TimeAnswer } from '@/stores/jobs/JobStore';
import { theme } from '@/theme/theme';

export interface VisitProposalProps {
  proposal: Proposal;
  // The time has passed by the phone's clock: no Accept, only Keep or Withdraw.
  expired: boolean;
  // The other party's name.
  name: string;
  // The answer waiting on the server, if any.
  busy: TimeAnswer | null;
  // Another action is in flight.
  disabled: boolean;
  error: string | null;
  onAccept: () => void;
  onDecline: () => void;
  onWithdraw: () => void;
}

// An open new time for the next visit, under it in the Visits card on both
// job screens: the other side's to accept or decline, or the viewer's own to
// withdraw. Shown only as the server last returned it.
export function VisitProposal({
  proposal,
  expired,
  name,
  busy,
  disabled,
  error,
  onAccept,
  onDecline,
  onWithdraw,
}: VisitProposalProps) {
  const when = `${formatDay(proposal.start)}, ${formatTime(proposal.start)}`;
  const locked = disabled || busy !== null;
  return (
    <View style={styles.block}>
      <Typography variant="overline" color="textMuted.default">
        {expired ? 'Proposed time passed' : 'New time proposed'}
      </Typography>
      <Typography variant="title" color="text.heading">
        {when}
      </Typography>
      <Typography variant="bodySmall" color="textMuted.default">
        {proposal.isMine ? 'Sent to' : 'From'} {name}. The visit keeps its length.
      </Typography>
      {expired ? (
        <Notice
          tone="warning"
          message={
            proposal.isMine
              ? 'This time has passed. Withdraw it to propose another.'
              : 'This time has passed. Keep the current time, or propose another.'
          }
        />
      ) : null}
      {error !== null ? <Notice message={error} /> : null}
      {proposal.isMine ? (
        <Link
          label={busy === 'withdrawTime' ? 'Withdrawing…' : 'Withdraw'}
          accessibilityLabel={`Withdraw the new time, ${when}`}
          disabled={locked}
          onPress={onWithdraw}
        />
      ) : (
        <>
          {expired ? null : (
            <Button
              label="Accept new time"
              accessibilityLabel={`Accept the new time, ${when}`}
              fullWidth
              loading={busy === 'acceptTime'}
              disabled={locked}
              onPress={onAccept}
            />
          )}
          <Link
            label={busy === 'declineTime' ? 'Keeping…' : 'Keep current time'}
            accessibilityLabel={`Keep the current time and decline ${when}`}
            disabled={locked}
            onPress={onDecline}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Set apart from the visit rows above it.
  block: {
    gap: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
  },
});
