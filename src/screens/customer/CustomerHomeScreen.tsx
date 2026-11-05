import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { categoriesStore } from '@/stores/CategoriesStore';
import { districtStore } from '@/stores/DistrictStore';
import { intakeStore } from '@/stores/IntakeStore';
import { theme } from '@/theme/theme';

const COLUMNS = 2;

// Layout and copy from Figma "Home (1)" (PNG export): the district, then the
// trades grid. A tile opens that trade's provider list.
export const CustomerHomeScreen = observer(function CustomerHomeScreen() {
  useFocusEffect(
    useCallback(() => {
      categoriesStore.load();
    }, []),
  );

  return (
    <Screen edges={['top', 'right', 'left']}>
      <ScrollView contentContainerStyle={styles.content}>
        {districtStore.isHydrated ? (
          <Button
            label={districtStore.selected ?? 'Choose your district'}
            accessibilityLabel={
              districtStore.selected
                ? `District: ${districtStore.selected}. Change district`
                : 'Choose your district'
            }
            variant="ghost"
            size="sm"
            leftIcon={<Icon name="location-outline" color="primary.default" />}
            onPress={() => router.push('/district')}
          />
        ) : null}

        <Button
          label="Describe a problem"
          fullWidth
          onPress={() => {
            // A booked session is frozen; the next problem starts a new one.
            if (intakeStore.isBooked) intakeStore.startNew();
            router.push('/intake');
          }}
        />

        <Typography variant="heading6" color="text.heading">
          Trades
        </Typography>

        {categoriesStore.error ? (
          <ErrorState
            message={categoriesStore.error}
            onRetry={() => categoriesStore.load()}
            retrying={categoriesStore.isLoading}
          />
        ) : !categoriesStore.hasLoaded ? (
          <Spinner accessibilityLabel="Loading trades" />
        ) : categoriesStore.isEmpty ? (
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
                  <Typography variant="captionS" color="text.secondary" align="center">
                    {category.name}
                  </Typography>
                </Card>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: theme.spacing.lg,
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
});
