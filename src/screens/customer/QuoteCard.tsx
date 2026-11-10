import { StyleSheet, View } from 'react-native';

import type { RequestItem } from '@/api/requests';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Notice } from '@/components/ui/Notice';
import { Typography } from '@/components/ui/Typography';
import { formatDate, formatDay, formatTime } from '@/lib/dateTime';
import { formatPrice } from '@/lib/price';
import { DetailRow } from '@/screens/shared/DetailRow';
import { partLabel } from '@/screens/shared/PartRows';
import { theme } from '@/theme/theme';

export interface QuoteCardProps {
  price: string;
  // A new price proposed mid-job rather than the first quote.
  isRevision: boolean;
  // Why the provider revised the price, as they wrote it; null when none.
  reason: string | null;
  // The job's parts, shown by name and quantity only; the estimated prices
  // needn't add up to the quote. Left out when empty.
  parts: RequestItem[];
  // Whether the price waits on the customer; otherwise it is agreed.
  canRespond: boolean;
  // The time accepting a first quote books, as the server sent it; null when
  // the request has none.
  requestedStart: string | null;
  // When the provider recorded the cash payment; null until then. Shown
  // only under an agreed price.
  paidAt: string | null;
  // The answer waiting on the server, if any.
  busy: 'accept' | 'decline' | null;
  // Accepting failed because the time was taken; set with its message, and
  // the way out (a new time) replaces Accept.
  slotTakenMessage: string | null;
  onAccept: () => void;
  onDecline: () => void;
  onPickTime: () => void;
}

// Names the time accepting books, so the customer doesn't look for it above.
function firstQuoteHint(requestedStart: string | null): string {
  if (requestedStart === null) return 'Accept to book this job, or decline the quote.';
  return `Accept to book ${formatDay(requestedStart)}, ${formatTime(requestedStart)}, or decline the quote.`;
}

// The job's price: a quote to answer, a revised one mid-job with the
// provider's reason, or the agreed one. One card for all three.
export function QuoteCard({
  price,
  isRevision,
  reason,
  parts,
  canRespond,
  requestedStart,
  paidAt,
  busy,
  slotTakenMessage,
  onAccept,
  onDecline,
  onPickTime,
}: QuoteCardProps) {
  const title = !canRespond ? 'Agreed price' : isRevision ? 'New price' : 'Quote';

  return (
    <Card variant="flat">
      <View style={styles.body}>
        <View style={styles.spread}>
          <Typography variant="heading7Bold" color="text.heading">
            {title}
          </Typography>
          <Typography variant="heading6Semibold" color="primary.default">
            {formatPrice(price)}
          </Typography>
        </View>
        {parts.length > 0 ? (
          <View style={styles.parts}>
            <Typography variant="captionM" color="textMuted.default">
              Parts for this job
            </Typography>
            {parts.map((part) => (
              <Typography key={part.id} variant="bodyM" color="text.heading">
                {partLabel(part)}
              </Typography>
            ))}
          </View>
        ) : null}
        {!canRespond && paidAt !== null ? (
          <DetailRow label="Paid in cash" value={formatDate(paidAt)} />
        ) : null}
        {canRespond ? (
          <>
            {isRevision && reason !== null ? (
              <Typography variant="bodyM" color="text.heading">
                {reason}
              </Typography>
            ) : null}
            {slotTakenMessage !== null ? (
              <Notice message={slotTakenMessage} />
            ) : (
              <Typography variant="bodyS" color="textMuted.default">
                {isRevision
                  ? 'The provider found more work. Accept the new price or keep the agreed one.'
                  : firstQuoteHint(requestedStart)}
              </Typography>
            )}
            <View style={styles.actions}>
              <View style={styles.action}>
                <Button
                  label={isRevision ? 'Keep agreed price' : 'Decline'}
                  variant="outline"
                  fullWidth
                  loading={busy === 'decline'}
                  disabled={busy !== null}
                  onPress={onDecline}
                />
              </View>
              <View style={styles.action}>
                {slotTakenMessage !== null ? (
                  <Button
                    label="Pick another time"
                    fullWidth
                    disabled={busy !== null}
                    onPress={onPickTime}
                  />
                ) : (
                  <Button
                    label="Accept"
                    fullWidth
                    loading={busy === 'accept'}
                    disabled={busy !== null}
                    onPress={onAccept}
                  />
                )}
              </View>
            </View>
          </>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: theme.spacing.sm,
  },
  spread: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  parts: {
    gap: theme.spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  action: {
    flex: 1,
  },
});
