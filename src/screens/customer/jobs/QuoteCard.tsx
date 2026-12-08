import { StyleSheet, View } from 'react-native';

import type { RequestItem } from '@/api/requests';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Notice } from '@/components/ui/Notice';
import { Typography } from '@/components/ui/Typography';
import { formatDate, formatDay, formatTime } from '@/lib/dateTime';
import { formatPrice } from '@/lib/price';
import { DetailRow } from '@/screens/shared/pieces/DetailRow';
import { partLabel } from '@/screens/shared/jobs/PartRows';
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
  // Why the time won't do (just taken, or already passed); while set, the
  // way out (a new time) replaces Accept.
  retimeMessage: string | null;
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
  retimeMessage,
  onAccept,
  onDecline,
  onPickTime,
}: QuoteCardProps) {
  const title = !canRespond ? 'Agreed price' : isRevision ? 'New price' : 'Quote';

  return (
    <Card variant="flat">
      <View style={styles.body}>
        {/* The price is the decision, so it leads the card. */}
        <View style={styles.figure}>
          <Typography variant="overline" color="textMuted.default">
            {title}
          </Typography>
          <Typography variant="headline" color="primary.default">
            {formatPrice(price)}
          </Typography>
        </View>
        {parts.length > 0 ? (
          <View style={styles.parts}>
            <Typography variant="labelSmall" color="textMuted.default">
              Parts for this job
            </Typography>
            {parts.map((part) => (
              <Typography key={part.id} variant="body" color="text.heading">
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
              <Typography variant="body" color="text.heading">
                {reason}
              </Typography>
            ) : null}
            {retimeMessage !== null ? (
              // A caution, not a failure: the time won't do, a new one will.
              <Notice tone="warning" message={retimeMessage} />
            ) : (
              <Typography variant="bodySmall" color="textMuted.default">
                {isRevision
                  ? 'The provider found more work. Accept the new price or keep the agreed one.'
                  : firstQuoteHint(requestedStart)}
              </Typography>
            )}
            {/* Stacked, main action first: side by side, "Keep agreed price"
                wrapped to two lines and stretched both buttons. */}
            <View style={styles.actions}>
              {retimeMessage !== null ? (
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
              <Button
                label={isRevision ? 'Keep agreed price' : 'Decline'}
                variant="outline"
                fullWidth
                loading={busy === 'decline'}
                disabled={busy !== null}
                onPress={onDecline}
              />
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
  figure: {
    gap: theme.spacing.xs,
  },
  parts: {
    gap: theme.spacing.xs,
  },
  actions: {
    gap: theme.spacing.sm,
  },
});
