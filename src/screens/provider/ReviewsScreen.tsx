import { useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { RatingSummary } from '@/components/ui/RatingSummary';
import { Typography } from '@/components/ui/Typography';
import { ListSkeleton } from '@/screens/shared/ListSkeleton';
import { ReviewCard } from '@/screens/shared/ReviewCard';
import { myReviewsStore, REVIEW_LIST_LIMIT } from '@/stores/MyReviewsStore';
import { theme } from '@/theme/theme';

function reload(): void {
  myReviewsStore.load();
}

// Its spinner shows only on a pull, not on the refetch every visit sends.
function pull(): Promise<void> {
  return myReviewsStore.pull.run(() => myReviewsStore.load());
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
        {store.error ? (
          <LoadState>
            <ErrorState message={store.error} onRetry={reload} retrying={store.isLoading} />
          </LoadState>
        ) : (
          <ListSkeleton accessibilityLabel="Loading your reviews" />
        )}
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'right', 'left']} background="surface.background">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={store.pull.isPulling} onRefresh={pull} />}>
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
            <RatingSummary average={rating.average} count={rating.count} />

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
  title: {
    padding: theme.spacing.lg,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  list: {
    gap: theme.spacing.sm,
  },
});
