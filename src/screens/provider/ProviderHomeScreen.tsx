import { useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Link } from '@/components/ui/Link';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { JobCard } from '@/screens/shared/JobCard';
import { authStore } from '@/stores/AuthStore';
import { jobsStore } from '@/stores/JobsStore';
import { theme } from '@/theme/theme';

const ROLE = REQUEST_ACTOR_ROLE.PROVIDER;

function reload(): void {
  jobsStore.load(ROLE);
}

// The provider's inbox: every job booked with them, newest first, laid out
// like the customer's My jobs (no provider design exists). Fetched again on
// every visit and on pull. Opening a job comes with the job brief (C2-2).
export const ProviderHomeScreen = observer(function ProviderHomeScreen() {
  useFocusEffect(useCallback(reload, []));

  const store = jobsStore;
  // Until load() runs on focus, the store may still hold the other side.
  const hasJobs = store.role === ROLE && store.hasLoaded;

  return (
    <Screen background="surface.background">
      <View style={styles.header}>
        <View style={styles.title}>
          <Typography variant="heading2" color="text.secondary">
            {authStore.user?.fullName}
          </Typography>
          <Typography variant="bodyM" color="textMuted.default">
            Your jobs
          </Typography>
        </View>
        <Link label="Log out" variant="muted" onPress={() => authStore.logout()} />
      </View>
      {authStore.error ? (
        <View style={styles.notice}>
          <Notice message={authStore.error} />
        </View>
      ) : null}

      {!hasJobs && store.error ? (
        <View style={styles.state}>
          <ErrorState message={store.error} onRetry={reload} retrying={store.isLoading} />
        </View>
      ) : !hasJobs ? (
        <View style={styles.state}>
          <Spinner accessibilityLabel="Loading your jobs" />
        </View>
      ) : store.isEmpty ? (
        <View style={styles.state}>
          <EmptyState message="No requests yet. Customers who book you will show up here." />
        </View>
      ) : (
        <FlatList
          data={store.requests}
          keyExtractor={(job) => job.id}
          renderItem={({ item }) => <JobCard job={item} role={ROLE} />}
          contentContainerStyle={styles.list}
          refreshing={store.isLoading}
          onRefresh={reload}
          ListHeaderComponent={store.error ? <Notice message={store.error} /> : null}
        />
      )}
    </Screen>
  );
});

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
  },
  title: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  notice: {
    paddingHorizontal: theme.spacing.lg,
  },
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  list: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
});
