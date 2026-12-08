import { router, Stack, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadState } from '@/components/ui/LoadState';
import { RefreshControl } from '@/components/ui/RefreshControl';
import { Screen } from '@/components/ui/Screen';
import { Typography } from '@/components/ui/Typography';
import { PROVIDER_SORT, type ProviderSort } from '@/lib/enums';
import { toSessionBookingParams, type SessionBooking } from '@/lib/sessionBooking';
import { ListSkeleton } from '@/screens/shared/pieces/ListSkeleton';
import { categoriesStore } from '@/stores/app/CategoriesStore';
import { districtStore } from '@/stores/app/DistrictStore';
import { providerSearchStore } from '@/stores/booking/ProviderSearchStore';
import { theme } from '@/theme/theme';

import { ProviderCard } from './ProviderCard';

const SORT_LABELS: Record<ProviderSort, string> = {
  [PROVIDER_SORT.RATING]: 'Top rated',
  [PROVIDER_SORT.PRICE]: 'Lowest price',
  [PROVIDER_SORT.AVAILABILITY]: 'Soonest available',
};

const SORTS = Object.values(PROVIDER_SORT);

export interface ProviderListScreenProps {
  // Null when the route's parameter isn't a trade id.
  categoryId: number | null;
  // Set when booking from an intake session.
  session: SessionBooking | null;
}

// Layout from "Tasker list.png", with the server's three orders as chips in
// place of the sort and filter sheet. Searches the customer's district, or
// every district when none is chosen, again on every visit.
export const ProviderListScreen = observer(function ProviderListScreen({
  categoryId,
  session,
}: ProviderListScreenProps) {
  // Primitives, so the callbacks below stay stable across renders.
  const intakeSessionId = session?.intakeSessionId ?? null;
  const durationMinutes = session?.durationMinutes ?? null;
  const isUrgent = session?.isUrgent ?? false;

  useFocusEffect(
    useCallback(() => {
      if (categoryId !== null) {
        void providerSearchStore.search(categoryId, districtStore.selected, durationMinutes);
      }
    }, [categoryId, durationMinutes]),
  );

  // Stable for the memoised cards. The trade, and a session booking, go
  // along for the booking.
  const openProfile = useCallback(
    (providerId: string) => {
      if (categoryId === null) return;
      const booking =
        intakeSessionId !== null && durationMinutes !== null
          ? { intakeSessionId, durationMinutes, isUrgent }
          : null;
      router.push({
        pathname: '/providers/[id]',
        params: {
          id: providerId,
          categoryId: String(categoryId),
          ...toSessionBookingParams(booking),
        },
      });
    },
    [categoryId, intakeSessionId, durationMinutes, isUrgent],
  );

  const title = categoryId === null ? '' : (categoriesStore.find(categoryId)?.name ?? '');
  const store = providerSearchStore;
  // Until search() runs on focus, the store may still hold another trade.
  const isCurrent = categoryId !== null && store.categoryId === categoryId;

  if (categoryId === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        <Stack.Screen options={{ title }} />
        <LoadState>
          <EmptyState message="This trade couldn't be found." />
        </LoadState>
      </Screen>
    );
  }

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <Stack.Screen options={{ title }} />
      <View style={styles.sorts}>
        <ChipRow accessibilityLabel="Sort providers" selection="single">
          {SORTS.map((sort) => (
            <Chip
              key={sort}
              label={SORT_LABELS[sort]}
              selected={store.sort === sort}
              selection="single"
              onPress={() => store.setSort(sort)}
            />
          ))}
        </ChipRow>
      </View>

      {isCurrent && store.error ? (
        <LoadState>
          <ErrorState
            message={store.error}
            onRetry={() => store.refresh()}
            retrying={store.isLoading}
          />
        </LoadState>
      ) : !isCurrent || !store.hasLoaded ? (
        <ListSkeleton accessibilityLabel="Loading providers" />
      ) : store.isEmpty ? (
        <LoadState>
          <EmptyState
            message={
              store.area
                ? `No one offers this trade in ${store.area} right now.`
                : 'No one offers this trade right now.'
            }
            action={
              store.area
                ? { label: 'Change district', onPress: () => router.push('/district') }
                : undefined
            }
          />
        </LoadState>
      ) : (
        <FlatList
          data={store.providers}
          keyExtractor={(provider) => provider.id}
          renderItem={({ item }) => <ProviderCard provider={item} onPress={openProfile} />}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={store.pull.isPulling}
              onRefresh={() => store.pull.run(() => store.refresh())}
            />
          }
          ListHeaderComponent={
            <Typography variant="bodySmall" color="textMuted.strong">
              Results ({store.resultCount}) · {store.area ?? 'All districts'}
            </Typography>
          }
        />
      )}
    </Screen>
  );
});

const styles = StyleSheet.create({
  sorts: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
  },
  list: {
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
});
