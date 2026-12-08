import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Banner } from '@/components/ui/Banner';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { HeroHeader } from '@/components/ui/HeroHeader';
import { Icon } from '@/components/ui/Icon';
import { RefreshControl } from '@/components/ui/RefreshControl';
import { Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/Skeleton';
import { Typography } from '@/components/ui/Typography';
import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { LOAD_STATE } from '@/lib/loadState';
import { tradeIcon } from '@/lib/tradeIcons';
import { openIntake } from '@/screens/customer/intake/openIntake';
import { UpNextCard } from '@/screens/shared/jobs/UpNextCard';
import { categoriesStore } from '@/stores/app/CategoriesStore';
import { districtStore } from '@/stores/app/DistrictStore';
import { jobsStore } from '@/stores/jobs/JobsStore';
import { notificationsStore } from '@/stores/jobs/NotificationsStore';
import { tradeSearchStore } from '@/stores/booking/TradeSearchStore';
import { theme } from '@/theme/theme';

const COLUMNS = 3;

function openJob(jobId: string): void {
  router.push({ pathname: '/jobs/[id]', params: { id: jobId } });
}

// The hero's field: a fresh search each time it opens.
function openSearch(): void {
  tradeSearchStore.clear();
  router.push('/search');
}

// The same three loads as a visit. The spinner is the jobs list's, so the Jobs
// tab shows it too while its jobs reload.
function pull(): Promise<void> {
  return jobsStore.pull.run(() =>
    Promise.all([
      categoriesStore.load(),
      notificationsStore.load(),
      jobsStore.load(REQUEST_ACTOR_ROLE.CUSTOMER),
    ]),
  );
}

const SKELETON_TILES = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];

// The trades' first load: two rows of tiles in the grid's own cells, an icon's
// circle over a name's line, where the real tiles will be. One stop for a
// screen reader.
function TradesSkeleton() {
  return (
    <View
      style={styles.grid}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading trades">
      {SKELETON_TILES.map((tile) => (
        <View key={tile} style={styles.cell}>
          <Card variant="tile" entering="none">
            <View style={styles.tile}>
              <Skeleton shape="circle" size="md" />
              <Skeleton shape="line" variant="bodySmall" width="long" align="center" />
            </View>
          </Card>
        </View>
      ))}
    </View>
  );
}

// Figma node 32:5579 ("Home"): the blue header with the district and a field
// that opens the trade search, then the job that is up next (none while
// the jobs load or fail: the Jobs tab shows that error), then the design's
// banner, Home's one way into the AI, then the trades grid. A tile opens that trade's provider list. The bell
// opens notifications, with a dot while any is unread.
export const CustomerHomeScreen = observer(function CustomerHomeScreen() {
  useFocusEffect(
    useCallback(() => {
      void categoriesStore.load();
      void notificationsStore.load();
      void jobsStore.load(REQUEST_ACTOR_ROLE.CUSTOMER);
      // Light icons on the blue header, only while Home is showing.
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  return (
    <Screen edges={['right', 'left']} background="surface.background">
      <ScrollView
        refreshControl={<RefreshControl refreshing={jobsStore.pull.isPulling} onRefresh={pull} />}>
        <HeroHeader
          location={
            districtStore.isHydrated ? (districtStore.selected ?? 'Choose your district') : null
          }
          locationAccessibilityLabel={
            districtStore.selected
              ? `District: ${districtStore.selected}. Change district`
              : 'Choose your district'
          }
          onLocationPress={() => router.push('/district')}
          title="I need help with"
          fieldIcon="search-outline"
          fieldPlaceholder="Search trades, e.g. plumber"
          fieldAccessibilityLabel="Search trades"
          onFieldPress={openSearch}
          bell={{
            hasUnread: notificationsStore.hasUnread,
            onPress: () => router.push('/notifications'),
          }}
        />

        <View style={styles.content}>
          {jobsStore.upNext ? (
            <UpNextCard
              job={jobsStore.upNext}
              role={REQUEST_ACTOR_ROLE.CUSTOMER}
              slip={jobsStore.slip(jobsStore.upNext)}
              onPress={openJob}
            />
          ) : null}
          <Banner
            label={{ text: 'Fixify AI', icon: 'sparkles' }}
            text="Not sure who to call?"
            supporting="Describe it or send a photo, and we'll suggest the trade."
            image={require('@/assets/images/home-banner.png')}
            onPress={openIntake}
            action="Ask Fixify AI"
            accessibilityLabel="Not sure who to call? Describe it or send a photo, and Fixify AI suggests the trade"
          />

          <View style={styles.trades}>
            <Typography variant="title" color="text.heading">
              Trades
            </Typography>

            {categoriesStore.loadState === LOAD_STATE.ERROR && categoriesStore.error !== null ? (
              <ErrorState
                message={categoriesStore.error}
                onRetry={() => categoriesStore.load()}
                retrying={categoriesStore.isLoading}
              />
            ) : categoriesStore.loadState === LOAD_STATE.LOADING ? (
              <TradesSkeleton />
            ) : categoriesStore.loadState === LOAD_STATE.EMPTY ? (
              <EmptyState message="No trades are available right now." />
            ) : (
              <View style={styles.grid}>
                {categoriesStore.categories.map((category) => (
                  <View key={category.id} style={styles.cell}>
                    <Card
                      variant="tile"
                      accessibilityLabel={`${category.name} providers`}
                      onPress={() =>
                        router.push({
                          pathname: '/providers',
                          params: { categoryId: String(category.id) },
                        })
                      }>
                      <View style={styles.tile}>
                        <Icon name={tradeIcon(category.name)} size="xl" color="primary.default" />
                        <Typography variant="bodySmall" color="text.heading" align="center">
                          {category.name}
                        </Typography>
                      </View>
                    </Card>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  trades: {
    gap: theme.spacing.md,
  },
  // Each cell pads half the gap on both sides; the grid's negative margin
  // cancels it at the outer edges.
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -theme.spacing.xs,
    rowGap: theme.spacing.sm,
  },
  cell: {
    width: `${100 / COLUMNS}%`,
    paddingHorizontal: theme.spacing.xs,
  },
  tile: {
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
});
