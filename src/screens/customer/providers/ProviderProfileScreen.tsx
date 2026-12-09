import { useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadState } from '@/components/ui/LoadState';
import { Page } from '@/components/ui/Page';
import { ProfileHeader, type ProfileStat } from '@/components/ui/ProfileHeader';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { RatingSummary } from '@/components/ui/RatingSummary';
import { Typography } from '@/components/ui/Typography';
import { formatPrice } from '@/lib/price';
import { providerDetails } from '@/lib/providerText';
import { formatRating, ratedAverage } from '@/lib/stars';
import type { SessionBooking } from '@/lib/sessionBooking';
import { ProfileBookFooter } from '@/screens/customer/providers/ProfileBookFooter';
import { ProfileSlotsSection } from '@/screens/customer/providers/ProfileSlotsSection';
import { CallButton } from '@/screens/shared/pieces/CallButton';
import { DetailSkeleton } from '@/screens/shared/pieces/DetailSkeleton';
import { ReviewCard } from '@/screens/shared/pieces/ReviewCard';
import { jobStore } from '@/stores/jobs/JobStore';
import {
  PROVIDER_NOT_FOUND_MESSAGE,
  providerProfileStore,
} from '@/stores/booking/ProviderProfileStore';
import { theme } from '@/theme/theme';

export interface ProviderProfileScreenProps {
  // Null when the route's id isn't a provider id.
  providerId: string | null;
  // The trade the customer searched, when they came from the list.
  categoryId: number | null;
  // Set when booking from an intake session: its length is fixed.
  session: SessionBooking | null;
  // Set when picking a new time for a job whose time was taken on accept: the
  // length is the job's, and the chosen time changes that job, not a new one.
  retimeJobId: string | null;
}

// Figma node 24:6002 ("Tasker Profile"), reduced to what the server sends:
// initials in place of a photo, and no sub-ratings, reviewer names, badges or
// calendar. A time can be chosen and booked only for the searched trade, and
// never on your own profile.
export const ProviderProfileScreen = observer(function ProviderProfileScreen({
  providerId,
  categoryId,
  session,
  retimeJobId,
}: ProviderProfileScreenProps) {
  // Only while the job store still holds that job, so a new time can never
  // reach another job, or turn into a second booking.
  const retiming = jobStore.isOpen(retimeJobId);
  // A primitive, so the focus callback stays stable across renders.
  const fixedDuration = retiming ? jobStore.visitMinutes : (session?.durationMinutes ?? null);

  useFocusEffect(
    useCallback(() => {
      if (providerId !== null) {
        void providerProfileStore.open(providerId, fixedDuration);
      }
    }, [providerId, fixedDuration]),
  );

  const store = providerProfileStore;
  // Until open() runs, the store may still hold the previous provider.
  const isCurrent = providerId !== null && store.providerId === providerId;
  const profile = isCurrent ? store.profile : null;

  if (providerId === null || (isCurrent && store.error) || profile === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        {providerId === null ? (
          <LoadState>
            <EmptyState message={PROVIDER_NOT_FOUND_MESSAGE} />
          </LoadState>
        ) : isCurrent && store.error ? (
          <LoadState>
            <ErrorState
              message={store.error}
              onRetry={() => store.refresh()}
              retrying={store.isLoading}
            />
          </LoadState>
        ) : (
          <DetailSkeleton accessibilityLabel="Loading profile" lead="profile" />
        )}
      </Screen>
    );
  }

  const rate = categoryId === null ? null : store.rateFor(categoryId);
  // A retime link whose job is gone offers no times to pick.
  const canBook = store.canBook(categoryId) && (retimeJobId === null || retiming);
  const { count } = profile.rating;
  const average = ratedAverage(profile.rating);
  const hasRating = average !== null;
  const stats: ProfileStat[] = [];
  if (rate !== null) stats.push({ value: formatPrice(rate), label: 'Starting price' });
  // The count beside the average: a high average from few ratings reads as
  // less sure (Baymard). With none yet, the provider is new, not hidden.
  stats.push(
    hasRating
      ? {
          value: formatRating(average),
          label: `${count} ${count === 1 ? 'review' : 'reviews'}`,
          icon: 'star-outline',
        }
      : { value: 'New', label: 'On Fixify' },
  );
  const showFooter = canBook && store.slotsByDay.length > 0;

  return (
    <Screen
      // The footer pads the bottom inset while it shows.
      edges={showFooter ? ['right', 'left'] : ['right', 'bottom', 'left']}
      background="surface.background"
      entering="none">
      <Page
        refreshing={store.pull.isPulling}
        onRefresh={() => store.pull.run(() => store.refresh())}>
        <ProfileHeader name={profile.fullName} subtitle={providerDetails(profile)} stats={stats} />

        <View style={styles.section}>
          <CallButton
            name={profile.fullName}
            onPress={() => store.call()}
            error={store.callError}
          />
        </View>

        {profile.bio ? (
          <Section title="Experience & specialities">
            <Typography variant="body" color="text.heading">
              {profile.bio}
            </Typography>
          </Section>
        ) : null}

        <Section title="Trades">
          {profile.categories.map((category) => (
            <View key={category.id} style={styles.spread}>
              <View style={styles.shrink}>
                <Typography variant="body" color="text.heading">
                  {category.name}
                </Typography>
              </View>
              {category.baseRate !== null ? (
                // The trade the customer searched stands out in brand blue.
                <Typography
                  variant="body"
                  color={category.id === categoryId ? 'primary.default' : 'textMuted.default'}>
                  from {formatPrice(category.baseRate)}
                </Typography>
              ) : null}
            </View>
          ))}
        </Section>

        <ProfileSlotsSection
          fixedDuration={fixedDuration}
          canBook={canBook}
          ownJobId={retiming ? retimeJobId : null}
        />

        {hasRating ? (
          <Section title="Customer ratings">
            <RatingSummary average={average} count={count} />
          </Section>
        ) : null}

        <Section title="Customer reviews">
          {profile.reviews.length === 0 ? (
            <EmptyState message="No reviews yet" />
          ) : (
            <View style={styles.section}>
              {profile.reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </View>
          )}
        </Section>
      </Page>

      {showFooter ? (
        <ProfileBookFooter
          retiming={retiming}
          ownJobId={retiming ? retimeJobId : null}
          categoryId={categoryId}
          session={session}
        />
      ) : null}
    </Screen>
  );
});

const styles = StyleSheet.create({
  section: {
    gap: theme.spacing.sm,
  },
  spread: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  // A long trade name wraps rather than pushing its price off screen.
  shrink: {
    flexShrink: 1,
  },
});
