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

// One customer review: its stars and date, then the comment when there is
// one (node 24:6002, review cards, without reviewer names, which the server
// doesn't send). On a provider's profile and on the provider's own reviews.
export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <Card variant="flat" entering="none">
      <View style={styles.body}>
        <View style={styles.spread}>
          <Stars value={review.rating} size="sm" />
          <Typography variant="bodySmall" color="textMuted.default">
            {/* Every review comes from a completed job (CLAUDE.md, the central rule). */}
            Completed job · {formatDate(review.createdAt)}
          </Typography>
        </View>
        {review.comment ? (
          <Typography variant="body" color="text.heading">
            {review.comment}
          </Typography>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: theme.spacing.md,
  },
  spread: {
    flexDirection: 'row',
    // At a large font the date drops under the stars.
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
    rowGap: theme.spacing.xs,
  },
});
