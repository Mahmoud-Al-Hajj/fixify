import { StyleSheet, View } from 'react-native';

import { Stars } from './Stars';
import { Typography } from './Typography';
import { formatRating, STAR_COUNT } from '@/lib/stars';
import { theme } from '@/theme/theme';

export interface RatingSummaryProps {
  // 0–5, from a rated provider; the screens check there is a rating first.
  average: number;
  count: number;
}

// A provider's overall rating (node 24:6002, "Customer Ratings"): the average
// large, the stars and how many ratings it rests on beside it. Read out as one
// stop rather than three.
export function RatingSummary({ average, count }: RatingSummaryProps) {
  const score = formatRating(average);
  const ratings = `${count} ${count === 1 ? 'rating' : 'ratings'}`;
  return (
    <View
      style={styles.summary}
      accessible
      accessibilityLabel={`Rated ${score} out of ${STAR_COUNT}, based on ${ratings}`}>
      <Typography variant="headline" color="text.heading">
        {score}
      </Typography>
      <View style={styles.group}>
        <Stars value={average} size="lg" />
        <Typography variant="bodySmall" color="textMuted.strong">
          Based on {ratings}
        </Typography>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  group: {
    gap: theme.spacing.xs,
  },
});
