import { useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { Stars } from '@/components/ui/Stars';
import { Typography } from '@/components/ui/Typography';
import { ReviewCard } from '@/screens/shared/ReviewCard';
import { myReviewsStore, REVIEW_LIST_LIMIT } from '@/stores/MyReviewsStore';
import { theme } from '@/theme/theme';

function reload(): void {
  myReviewsStore.load();
}

// The provider's own reviews. No provider design exists, so it borrows the
// customer-facing profile's Customer Ratings and review cards (node 24:6002):
// the average and its stars first, then the most recent reviews. Fetched
// again on every visit and on pull.
export const ReviewsScreen = observer(function ReviewsScreen() {
  useFocusEffect(useCallback(reload, []));

  const store = myReviewsStore;
  const { rating } = store;

  if (!store.hasLoaded || rating === null) {
    return (
      <Screen edges={['top', 'right', 'left']} background="surface.background">
        <View style={styles.title}>
          <Typography variant="heading4" color="text.heading">
            Your reviews
          </Typography>
        </View>
        <View style={styles.state}>
          {store.error ? (
            <ErrorState message={store.error} onRetry={reload} retrying={store.isLoading} />
          ) : (
            <Spinner accessibilityLabel="Loading your reviews" />
          )}
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'right', 'left']} background="surface.background">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={store.isLoading} onRefresh={reload} />}>
        <Typography variant="heading4" color="text.heading">
          Your reviews
        </Typography>
        {store.error ? <Notice message={store.error} /> : null}

        {store.isEmpty || rating.average === null ? (
          <EmptyState
            icon="star-outline"
            message="No reviews yet. Customers can review a job once you complete it."
          />
        ) : (
          <>
            <View style={styles.summary}>
              <Typography variant="heading4" color="text.heading">
                {rating.average.toFixed(1)}
              </Typography>
              <View style={styles.group}>
                <Stars value={rating.average} size="lg" />
                <Typography variant="bodyS" color="textMuted.strong">
                  Based on {rating.count} {rating.count === 1 ? 'rating' : 'ratings'}
                </Typography>
              </View>
            </View>

            <View style={styles.list}>
              {store.reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </View>

            {store.isTruncated ? (
              <Typography variant="bodyS" color="textMuted.default" align="center">
                Showing your {REVIEW_LIST_LIMIT} most recent reviews
              </Typography>
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  title: {
    padding: theme.spacing.lg,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  group: {
    gap: theme.spacing.xs,
  },
  list: {
    gap: theme.spacing.sm,
  },
});
