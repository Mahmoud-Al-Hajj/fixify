import { StyleSheet, View } from 'react-native';

import type { PublicReview } from '@/api/providers';
import { Card } from '@/components/ui/Card';
import { Stars } from '@/components/ui/Stars';
import { Typography } from '@/components/ui/Typography';
import { formatDate } from '@/lib/dateTime';
import { theme } from '@/theme/theme';

export interface ReviewCardProps {
  review: PublicReview;
}

// One customer review (node 24:6002, review cards): the same header on every
// card, the date over "Completed job" where the design has the reviewer (the
// server sends no reviewer), the stars on the right; then the comment, or a
// muted line saying there is none, so every card has the same shape. On a
// provider's profile and on the provider's own reviews.
export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <Card variant="flat" entering="none">
      <View style={styles.body}>
        <View style={styles.header}>
          <View style={styles.when}>
            <Typography variant="label" color="text.heading">
              {formatDate(review.createdAt)}
            </Typography>
            {/* Every review comes from a completed job (CLAUDE.md, the central rule). */}
            <Typography variant="bodySmall" color="textMuted.default">
              Completed job
            </Typography>
          </View>
          <Stars value={review.rating} size="sm" />
        </View>
        {review.comment ? (
          <Typography variant="body" color="text.heading">
            {review.comment}
          </Typography>
        ) : (
          <Typography variant="bodySmall" color="textMuted.default">
            No written comment
          </Typography>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: theme.spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: theme.spacing.md,
  },
  // Takes the room the stars leave, so a long date wraps instead of
  // pushing the stars off the card at a large font.
  when: {
    flex: 1,
  },
});
