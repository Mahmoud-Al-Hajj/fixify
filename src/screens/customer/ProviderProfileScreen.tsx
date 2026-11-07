import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { ProfileHeader, type ProfileStat } from '@/components/ui/ProfileHeader';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { Stars } from '@/components/ui/Stars';
import { Typography } from '@/components/ui/Typography';
import { formatDate, formatDay, formatDuration, formatTime } from '@/lib/dateTime';
import { formatPrice } from '@/lib/price';
import type { SessionBooking } from '@/lib/sessionBooking';
import { bookingFormStore } from '@/stores/BookingFormStore';
import { jobStore } from '@/stores/JobStore';
import {
  PROVIDER_NOT_FOUND_MESSAGE,
  providerProfileStore,
  SLOT_DURATIONS,
} from '@/stores/ProviderProfileStore';
import { theme } from '@/theme/theme';

import { details } from './ProviderCard';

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
  const retiming = retimeJobId !== null && jobStore.jobId === retimeJobId;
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
        <View style={styles.state}>
          {providerId === null ? (
            <EmptyState message={PROVIDER_NOT_FOUND_MESSAGE} />
          ) : isCurrent && store.error ? (
            <ErrorState
              message={store.error}
              onRetry={() => store.refresh()}
              retrying={store.isLoading}
            />
          ) : (
            <Spinner accessibilityLabel="Loading profile" />
          )}
        </View>
      </Screen>
    );
  }

  const rate = categoryId === null ? null : store.rateFor(categoryId);
  // A retime link whose job is gone offers no times to pick.
  const canBook = store.canBook(categoryId) && (retimeJobId === null || retiming);
  const { average, count } = profile.rating;
  const hasRating = count > 0 && average !== null;
  const stats: ProfileStat[] = [];
  if (rate !== null) stats.push({ value: formatPrice(rate), label: 'Starting price' });
  if (hasRating) stats.push({ value: average.toFixed(1), label: 'Rating', icon: 'star-outline' });

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={store.isLoading} onRefresh={() => store.refresh()} />
        }>
        <ProfileHeader name={profile.fullName} subtitle={details(profile)} stats={stats} />

        <View style={styles.section}>
          <Button
            label="Call"
            accessibilityLabel={`Call ${profile.fullName}`}
            variant="outlinePrimary"
            leftIcon={<Icon name="call-outline" color="primary.default" />}
            fullWidth
            onPress={() => store.call()}
          />
          {store.callError ? (
            <Typography variant="bodyM" color="status.error">
              {store.callError}
            </Typography>
          ) : null}
        </View>

        {profile.bio ? (
          <View style={styles.section}>
            <Typography variant="heading6Semibold" color="text.heading">
              Experience & Specialities
            </Typography>
            <Typography variant="bodyM" color="text.heading">
              {profile.bio}
            </Typography>
          </View>
        ) : null}

        <View style={styles.section}>
          <Typography variant="heading6Semibold" color="text.heading">
            Trades
          </Typography>
          {profile.categories.map((category) => (
            <View key={category.id} style={styles.spread}>
              <Typography variant="bodyM">{category.name}</Typography>
              {category.baseRate !== null ? (
                <Typography variant="bodyM" color="textMuted.default">
                  from {formatPrice(category.baseRate)}
                </Typography>
              ) : null}
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Typography variant="heading6Semibold" color="text.heading">
            Available times
          </Typography>
          {fixedDuration !== null ? (
            <Typography variant="bodyM" color="textMuted.default">
              Times for a job of {formatDuration(fixedDuration)}
            </Typography>
          ) : (
            <View style={styles.wrap}>
              {SLOT_DURATIONS.map((minutes) => (
                <Chip
                  key={minutes}
                  label={formatDuration(minutes)}
                  selected={store.durationMinutes === minutes}
                  selection="single"
                  onPress={() => store.setDuration(minutes)}
                />
              ))}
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
            store.slotsByDay.map((day) => (
              <View key={day.date} style={styles.group}>
                <Typography variant="captionL" color="text.heading">
                  {formatDay(day.slots[0].start)}
                </Typography>
                {/* Times can be chosen only where they can be booked. */}
                <View style={canBook ? styles.section : styles.wrap}>
                  {day.slots.map((slot) => {
                    const label = `${formatTime(slot.start)} – ${formatTime(slot.end)}`;
                    return canBook ? (
                      <Chip
                        key={slot.start}
                        label={label}
                        selected={store.selectedSlotStart === slot.start}
                        selection="single"
                        onPress={() => store.selectSlot(slot.start)}
                      />
                    ) : (
                      <Typography key={slot.start} variant="bodyM" color="text.secondary">
                        {label}
                      </Typography>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </View>

        {hasRating ? (
          <View style={styles.ratings}>
            <Typography variant="heading6Semibold" color="text.heading">
              Customer Ratings
            </Typography>
            <View style={styles.summary}>
              <Typography variant="heading4" color="text.heading">
                {average.toFixed(1)}
              </Typography>
              <View style={styles.group}>
                <Stars value={average} size="lg" />
                <Typography variant="bodyS" color="textMuted.strong">
                  Based on {count} {count === 1 ? 'rating' : 'ratings'}
                </Typography>
              </View>
            </View>
          </View>
        ) : null}

        <View style={styles.reviews}>
          <Typography variant="heading6Semibold" color="text.heading">
            Customer Reviews
          </Typography>
          {profile.reviews.length === 0 ? (
            <EmptyState message="No reviews yet" />
          ) : (
            <View style={styles.section}>
              {profile.reviews.map((review) => (
                <Card key={review.id} variant="flat">
                  <View style={styles.reviews}>
                    <View style={styles.spread}>
                      <Stars value={review.rating} size="sm" />
                      <Typography variant="captionS" color="textMuted.default">
                        {formatDate(review.createdAt)}
                      </Typography>
                    </View>
                    {review.comment ? (
                      <Typography variant="bodyM" color="text.heading">
                        {review.comment}
                      </Typography>
                    ) : null}
                  </View>
                </Card>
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
              {jobStore.retimeError ? (
                <Typography variant="bodyM" color="status.error">
                  {jobStore.retimeError}
                </Typography>
              ) : null}
            </>
          ) : (
            <Button
              label="Book this time"
              fullWidth
              disabled={store.selectedSlot === null}
              onPress={() => {
                const draft = store.bookingDraft(categoryId, intakeSessionId);
                if (draft === null) return;
                bookingFormStore.begin(draft);
                router.push('/book');
              }}
            />
          )}
        </View>
      ) : null}
    </Screen>
  );
});

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  group: {
    gap: theme.spacing.xs,
  },
  section: {
    gap: theme.spacing.sm,
  },
  ratings: {
    gap: theme.spacing.md,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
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
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
});
