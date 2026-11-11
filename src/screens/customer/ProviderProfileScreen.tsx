import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { ProfileHeader, type ProfileStat } from '@/components/ui/ProfileHeader';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Spinner } from '@/components/ui/Spinner';
import { RatingSummary } from '@/components/ui/RatingSummary';
import { Typography } from '@/components/ui/Typography';
import { formatDuration } from '@/lib/dateTime';
import { formatPrice } from '@/lib/price';
import { providerDetails } from '@/lib/providerText';
import { formatRating, ratedAverage } from '@/lib/stars';
import type { SessionBooking } from '@/lib/sessionBooking';
import { CallButton } from '@/screens/shared/CallButton';
import { DetailSkeleton } from '@/screens/shared/DetailSkeleton';
import { ReviewCard } from '@/screens/shared/ReviewCard';
import { DurationChips, SlotDayPicker } from '@/screens/shared/SlotPicker';
import { bookingFormStore } from '@/stores/BookingFormStore';
import { jobStore } from '@/stores/JobStore';
import { PROVIDER_NOT_FOUND_MESSAGE, providerProfileStore } from '@/stores/ProviderProfileStore';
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

// Back to the job once the server took the new time; the job screen
// refetches on focus and its quote names the new time.
async function retimeTo(start: string): Promise<void> {
  if (await jobStore.changeRequestedStart(start)) {
    router.back();
  }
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
  // Primitives, so the focus callback stays stable across renders.
  const intakeSessionId = session?.intakeSessionId ?? null;
  const fixedDuration = retiming ? jobStore.visitMinutes : (session?.durationMinutes ?? null);

  useFocusEffect(
    useCallback(() => {
      if (providerId !== null) {
        providerProfileStore.open(providerId, fixedDuration);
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
  if (hasRating)
    stats.push({ value: formatRating(average), label: 'Rating', icon: 'star-outline' });
  // Why the footer's button is off until a time is picked.
  const pickHint =
    store.selectedSlot === null ? (
      <Typography variant="bodyM" color="textMuted.default" align="center">
        Pick a time above.
      </Typography>
    ) : null;

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background" entering="none">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={store.pull.isPulling}
            onRefresh={() => store.pull.run(() => store.refresh())}
          />
        }>
        <ProfileHeader name={profile.fullName} subtitle={providerDetails(profile)} stats={stats} />

        <View style={styles.section}>
          <CallButton
            name={profile.fullName}
            onPress={() => store.call()}
            error={store.callError}
          />
        </View>

        {profile.bio ? (
          <Section title="Experience & Specialities">
            <Typography variant="bodyM" color="text.heading">
              {profile.bio}
            </Typography>
          </Section>
        ) : null}

        <Section title="Trades">
          {profile.categories.map((category) => (
            <View key={category.id} style={styles.spread}>
              <View style={styles.shrink}>
                <Typography variant="bodyM">{category.name}</Typography>
              </View>
              {category.baseRate !== null ? (
                // The trade the customer searched stands out in brand blue.
                <Typography
                  variant="bodyM"
                  color={category.id === categoryId ? 'primary.default' : 'textMuted.default'}>
                  from {formatPrice(category.baseRate)}
                </Typography>
              ) : null}
            </View>
          ))}
        </Section>

        <Section title="Available times">
          {fixedDuration !== null ? (
            <Typography variant="bodyM" color="textMuted.default">
              Times for a job of {formatDuration(fixedDuration)}
            </Typography>
          ) : (
            <View style={styles.section}>
              <Typography variant="bodyM" color="textMuted.default">
                How long is the job?
              </Typography>
              <DurationChips
                selected={store.durationMinutes}
                onSelect={(minutes) => store.setDuration(minutes)}
              />
            </View>
          )}
          {store.notAccepting ? (
            <EmptyState message="Not taking new jobs right now." />
          ) : store.slotsError ? (
            <ErrorState
              message={store.slotsError}
              onRetry={() => store.refresh()}
              retrying={store.slotsLoading}
            />
          ) : !store.slotsLoaded ? (
            <Spinner accessibilityLabel="Loading available times" />
          ) : store.isSlotsEmpty ? (
            <EmptyState
              message={`No free time in the next 7 days for a job of ${formatDuration(store.durationMinutes)}.`}
            />
          ) : (
            // Times can be chosen only where they can be booked.
            <SlotDayPicker
              days={store.slotsByDay}
              shownDay={store.shownDay}
              onSelectDay={(date) => store.selectDay(date)}
              selectedStart={store.selectedSlotStart}
              onSelect={canBook ? (start) => store.selectSlot(start) : null}
            />
          )}
        </Section>

        {hasRating ? (
          <View style={styles.ratings}>
            <Typography variant="heading6Semibold" color="text.heading">
              Customer ratings
            </Typography>
            <RatingSummary average={average} count={count} />
          </View>
        ) : null}

        <View style={styles.reviews}>
          <Typography variant="heading6Semibold" color="text.heading">
            Customer reviews
          </Typography>
          {profile.reviews.length === 0 ? (
            <EmptyState message="No reviews yet" />
          ) : (
            <View style={styles.section}>
              {profile.reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Fixed below the scroll, like the design's Select button. */}
      {canBook && store.slotsByDay.length > 0 ? (
        <View style={styles.footer}>
          {retiming ? (
            <>
              <Button
                label="Use this time"
                fullWidth
                disabled={store.selectedSlot === null}
                loading={jobStore.actionInFlight === 'retime'}
                onPress={() => {
                  if (store.selectedSlot !== null) void retimeTo(store.selectedSlot.start);
                }}
              />
              {pickHint}
              {jobStore.otherActionError ? <Notice message={jobStore.otherActionError} /> : null}
            </>
          ) : (
            <>
              <Button
                label="Request this time"
                fullWidth
                disabled={store.selectedSlot === null}
                onPress={() => {
                  const draft = store.bookingDraft(categoryId, intakeSessionId);
                  if (draft === null) return;
                  bookingFormStore.begin(draft, session?.isUrgent ?? false);
                  router.push('/book');
                }}
              />
              {pickHint}
            </>
          )}
        </View>
      ) : null}
    </Screen>
  );
});

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  section: {
    gap: theme.spacing.sm,
  },
  ratings: {
    gap: theme.spacing.md,
  },
  reviews: {
    gap: theme.spacing.md,
  },
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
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
