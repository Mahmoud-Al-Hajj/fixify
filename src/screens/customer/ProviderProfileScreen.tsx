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
import { Rating } from '@/components/ui/Rating';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { formatDate, formatDay, formatDuration, formatTime } from '@/lib/dateTime';
import { formatPrice } from '@/lib/price';
import type { SessionBooking } from '@/lib/sessionBooking';
import { bookingFormStore } from '@/stores/BookingFormStore';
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
}

// Layout from "Tasker's Profile.png", reduced to what the server sends: no
// avatar, sub-ratings, reviewer names or calendar. A time can be chosen and
// booked only for the searched trade, and never on your own profile.
export const ProviderProfileScreen = observer(function ProviderProfileScreen({
  providerId,
  categoryId,
  session,
}: ProviderProfileScreenProps) {
  // Primitives, so the focus callback stays stable across renders.
  const intakeSessionId = session?.intakeSessionId ?? null;
  const fixedDuration = session?.durationMinutes ?? null;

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
      <Screen edges={['right', 'bottom', 'left']}>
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

  const subtitle = details(profile);
  const rate = categoryId === null ? null : store.rateFor(categoryId);
  const canBook = store.canBook(categoryId);

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={store.isLoading} onRefresh={() => store.refresh()} />
        }>
        <Card>
          <View style={styles.group}>
            <Typography variant="heading5" color="text.heading">
              {profile.fullName}
            </Typography>
            {subtitle ? (
              <Typography variant="caption" color="textMuted.subtle">
                {subtitle}
              </Typography>
            ) : null}
            <Rating average={profile.rating.average} count={profile.rating.count} />
            {rate !== null ? (
              <Typography variant="heading7Bold" color="text.heading">
                from {formatPrice(rate)}
              </Typography>
            ) : null}
          </View>
        </Card>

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
            <Typography variant="heading6" color="text.heading">
              About
            </Typography>
            <Typography variant="bodyM" color="text.secondary">
              {profile.bio}
            </Typography>
          </View>
        ) : null}

        <View style={styles.section}>
          <Typography variant="heading6" color="text.heading">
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
          <Typography variant="heading6" color="text.heading">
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
          {canBook && store.slotsByDay.length > 0 ? (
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
          ) : null}
        </View>

        <View style={styles.section}>
          <Typography variant="heading6" color="text.heading">
            Reviews
          </Typography>
          {profile.reviews.length === 0 ? (
            <EmptyState message="No reviews yet" />
          ) : (
            profile.reviews.map((review) => (
              <Card key={review.id}>
                <View style={styles.section}>
                  <View style={styles.spread}>
                    <View style={styles.row}>
                      <Icon name="star" size="sm" color="secondary.default" />
                      <Typography variant="captionL">{review.rating}</Typography>
                    </View>
                    <Typography variant="caption" color="textMuted.subtle">
                      {formatDate(review.createdAt)}
                    </Typography>
                  </View>
                  {review.comment ? (
                    <Typography variant="bodyM" color="text.secondary">
                      {review.comment}
                    </Typography>
                  ) : null}
                </View>
              </Card>
            ))
          )}
        </View>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
});
