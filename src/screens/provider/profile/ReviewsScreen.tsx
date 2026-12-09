import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { HeaderBand } from '@/components/ui/HeaderBand';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { Screen } from '@/components/ui/Screen';
import { RatingSummary } from '@/components/ui/RatingSummary';
import { Typography } from '@/components/ui/Typography';
import { ListSkeleton } from '@/screens/shared/pieces/ListSkeleton';
import { ReviewCard } from '@/screens/shared/pieces/ReviewCard';
import { myReviewsStore, REVIEW_LIST_LIMIT } from '@/stores/provider-profile/MyReviewsStore';
import { theme } from '@/theme/theme';

function reload(): void {
  void myReviewsStore.load();
}

// Its spinner shows only on a pull, not on the refetch every visit sends.
function pull(): Promise<void> {
  return myReviewsStore.pull.run(() => myReviewsStore.load());
}

// The provider's own reviews. No provider design exists, so it borrows the
// customer-facing profile's Customer Ratings and review cards (node 24:6002):
// the average and its stars first, then the most recent reviews. The title is
// Home's blue band ("Home (1).png"), as on the Jobs tab. Fetched again on every
// visit and on pull.
export const ReviewsScreen = observer(function ReviewsScreen() {
  useFocusEffect(
    useCallback(() => {
      reload();
      // Light icons on the blue band, only while this screen is showing.
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  const store = myReviewsStore;
  const { rating } = store;
  const band = <HeaderBand title="Your reviews" />;

  if (!store.hasLoaded || rating === null) {
    return (
      <Screen edges={['right', 'left']} background="surface.background">
        {band}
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
    <Screen edges={['right', 'left']} background="surface.background">
      {band}
      <Page refreshing={store.pull.isPulling} onRefresh={pull}>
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
              <Typography variant="bodySmall" color="textMuted.default" align="center">
                Showing your {REVIEW_LIST_LIMIT} most recent reviews
              </Typography>
            ) : null}
          </>
        )}
      </Page>
    </Screen>
  );
});

const styles = StyleSheet.create({
  list: {
    gap: theme.spacing.sm,
  },
});
