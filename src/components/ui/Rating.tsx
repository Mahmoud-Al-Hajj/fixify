import { StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import { Typography } from './Typography';
import { formatRating, ratedAverage } from '@/lib/stars';
import { theme } from '@/theme/theme';

export interface RatingProps {
  // Null when there are no reviews.
  average: number | null;
  count: number;
}

// "★ 4.8 (12 reviews)". With no reviews there is no star, so it never reads
// as a rating.
export function Rating({ average, count }: RatingProps) {
  const rated = ratedAverage({ average, count });
  return (
    <View style={styles.row}>
      {rated !== null ? (
        <>
          <Icon name="star" size="sm" color="secondary.dark" />
          <Typography variant="labelSmall">{formatRating(rated)}</Typography>
          <Typography variant="bodySmall" color="textMuted.default">
            ({count} {count === 1 ? 'review' : 'reviews'})
          </Typography>
        </>
      ) : (
        <Typography variant="bodySmall" color="textMuted.default">
          No reviews yet
        </Typography>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
});
