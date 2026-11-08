import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import type { OfferedCategory, ProviderDetails } from '@/api/providers';
import { ErrorState } from '@/components/ui/ErrorState';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Notice } from '@/components/ui/Notice';
import { ProfileHeader, type ProfileStat } from '@/components/ui/ProfileHeader';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Typography } from '@/components/ui/Typography';
import { formatPrice } from '@/lib/price';
import { providerDetails } from '@/lib/providerText';
import { formatRating, ratedAverage } from '@/lib/stars';
import { tradeIcon } from '@/lib/tradeIcons';
import { hoursSummary } from '@/lib/workingHours';
import { confirmLogout } from '@/screens/shared/confirmLogout';
import { authStore } from '@/stores/AuthStore';
import { availabilityStore } from '@/stores/AvailabilityStore';
import { theme } from '@/theme/theme';

const NO_DISTRICT = "Not set. Customers searching a district won't find you";

function reload(): void {
  availabilityStore.load();
}

// The rating and review count once there are ratings; nothing before that, as
// customers see it.
function profileStats(profile: ProviderDetails): ProfileStat[] {
  const average = ratedAverage(profile.rating);
  if (average === null) return [];
  return [
    { value: formatRating(average), label: 'Rating', icon: 'star-outline' },
    { value: String(profile.rating.count), label: 'Reviews' },
  ];
}

// Taking new jobs: never optimistic. The switch shows the saved value and is
// disabled while a change is saved; a failed save leaves it where it was.
const AcceptingSwitch = observer(function AcceptingSwitch() {
  const store = availabilityStore;
  if (store.isAccepting === null) return null;
  const accepting = store.isAccepting;
  return (
    <View style={styles.section}>
      <ListGroup>
        <SwitchRow
          label="Taking new jobs"
          supporting={
            store.isSaving
              ? 'Saving…'
              : accepting
                ? 'Turn off to hide from search'
                : 'Turn on to show in search'
          }
          value={accepting}
          disabled={store.isSaving}
          onValueChange={(next) => store.setAccepting(next)}
        />
      </ListGroup>
      {store.saveError ? <Notice message={store.saveError} /> : null}
    </View>
  );
});

// The base rate for each trade, one row each, and the way to change them.
function RateRows({ categories }: { categories: OfferedCategory[] }) {
  return (
    <View style={styles.section}>
      <Typography variant="overline" color="textMuted.default">
        Trades and rates
      </Typography>
      <ListGroup>
        {categories.map(({ id, name, baseRate }) =>
          baseRate === null ? (
            <ListRow
              key={id}
              leadingIcon={tradeIcon(name)}
              title={name}
              supporting="No rate set"
              accessibilityLabel={`${name}, no rate set`}
            />
          ) : (
            <ListRow
              key={id}
              leadingIcon={tradeIcon(name)}
              title={name}
              value={`from ${formatPrice(baseRate)}`}
              accessibilityLabel={`${name}, from ${formatPrice(baseRate)}`}
            />
          ),
        )}
        <ListRow
          leadingIcon="construct-outline"
          title="Edit trades and rates"
          accessibilityLabel="Edit trades and rates"
          onPress={() => router.push('/trades')}
        />
      </ListGroup>
    </View>
  );
}

// Log out is reachable in every state, including a failed first load.
function LogOut() {
  return (
    <ListGroup>
      <ListRow
        leadingIcon="log-out-outline"
        title="Log out"
        tone="destructive"
        accessibilityLabel="Log out"
        onPress={confirmLogout}
      />
    </ListGroup>
  );
}

// The provider's own profile, pushed from their home under the native header
// "Your profile", opening on the card customers see (borrows "Tasker's
// Profile.png", node 24:6002). Read from their own GET /providers/:id through
// AvailabilityStore, on every visit and on pull.
export const ProviderAccountScreen = observer(function ProviderAccountScreen() {
  useFocusEffect(useCallback(() => reload(), []));

  const store = availabilityStore;
  const profile = store.profile;
  const user = authStore.user;

  if (profile === null) {
    return (
      <Screen edges={['top', 'right', 'left']} background="surface.background">
        <View style={styles.state}>
          {store.error ? (
            <ErrorState message={store.error} onRetry={reload} retrying={store.isLoading} />
          ) : (
            <Spinner accessibilityLabel="Loading your profile" />
          )}
        </View>
        <View style={styles.stateFooter}>
          <LogOut />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'right', 'left']} background="surface.background">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={store.isLoading} onRefresh={reload} />}>
        {store.error ? <Notice message={store.error} /> : null}

        <ProfileHeader
          name={user?.fullName ?? profile.fullName}
          subtitle={providerDetails(profile)}
          stats={profileStats(profile)}
        />
        <AcceptingSwitch />

        <ListGroup>
          <ListRow
            leadingIcon="location-outline"
            title="District"
            supporting={profile.area ?? NO_DISTRICT}
            actionLabel={profile.area ? 'Change' : 'Set'}
            accessibilityLabel={`District: ${profile.area ?? NO_DISTRICT}. ${profile.area ? 'Change' : 'Set'}`}
            onPress={() => router.push('/area')}
          />
          {store.workingHours !== null ? (
            <ListRow
              leadingIcon="time-outline"
              title="Working hours"
              supporting={hoursSummary(store.workingHours)}
              actionLabel="Change"
              accessibilityLabel={`Working hours: ${hoursSummary(store.workingHours)}. Change`}
              onPress={() => router.push('/hours')}
            />
          ) : null}
        </ListGroup>

        <RateRows categories={profile.categories} />

        {profile.bio ? (
          <View style={styles.section}>
            <Typography variant="overline" color="textMuted.default">
              About
            </Typography>
            <Typography variant="bodyM" color="text.heading">
              {profile.bio}
            </Typography>
          </View>
        ) : null}

        {user ? (
          <ListGroup>
            <ListRow
              leadingIcon="mail-outline"
              title={user.email}
              accessibilityLabel={`Email: ${user.email}`}
            />
            <ListRow
              leadingIcon="call-outline"
              title={user.phone}
              accessibilityLabel={`Phone: ${user.phone}`}
            />
            <ListRow
              leadingIcon="create-outline"
              title="Edit name and phone"
              accessibilityLabel="Edit name and phone"
              onPress={() => router.push('/edit-profile')}
            />
          </ListGroup>
        ) : null}

        {authStore.error ? <Notice message={authStore.error} /> : null}
        <LogOut />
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
  stateFooter: {
    padding: theme.spacing.lg,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  section: {
    gap: theme.spacing.sm,
  },
});
