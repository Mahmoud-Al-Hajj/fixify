import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import type { OfferedCategory, ProviderDetails } from '@/api/providers';
import { ErrorState } from '@/components/ui/ErrorState';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { ProfileHeader, type ProfileStat } from '@/components/ui/ProfileHeader';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { formatPrice } from '@/lib/price';
import { providerDetails } from '@/lib/providerText';
import { formatRating, ratedAverage } from '@/lib/stars';
import { tradeIcon } from '@/lib/tradeIcons';
import { hoursSummary } from '@/lib/workingHours';
import {
  EditDetailsRow,
  EmailRow,
  LogOutGroup,
  PhoneRow,
} from '@/screens/shared/account/AccountRows';
import { DetailSkeleton } from '@/screens/shared/pieces/DetailSkeleton';
import { authStore } from '@/stores/auth/AuthStore';
import { availabilityStore } from '@/stores/provider-profile/AvailabilityStore';
import { theme } from '@/theme/theme';

const NO_DISTRICT = "Not set. Customers searching a district won't find you";

function reload(): void {
  void availabilityStore.load();
}

// Its spinner shows only on a pull, not on the refetch every visit sends.
function pull(): Promise<void> {
  return availabilityStore.pull.run(() => availabilityStore.load());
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

// Accepting new jobs: never optimistic. The switch shows the saved value and is
// disabled while a change is saved; a failed save leaves it where it was.
const AcceptingSwitch = observer(function AcceptingSwitch() {
  const store = availabilityStore;
  if (store.isAccepting === null) return null;
  const accepting = store.isAccepting;
  return (
    <View style={styles.section}>
      <ListGroup>
        <SwitchRow
          label="Accepting new jobs"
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
    <Section title="Trades and rates" titleVariant="overline">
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
    </Section>
  );
}

// The provider's own profile, their Account tab, with no native header,
// opening on the card customers see (borrows "Tasker's Profile.png", node
// 24:6002). Read from their own GET /providers/:id through
// AvailabilityStore, on every visit and on pull.
export const ProviderAccountScreen = observer(function ProviderAccountScreen() {
  useFocusEffect(useCallback(() => reload(), []));

  const store = availabilityStore;
  const profile = store.profile;
  const user = authStore.user;

  if (profile === null) {
    return (
      <Screen edges={['top', 'right', 'left']} background="surface.background">
        {store.error ? (
          <LoadState>
            <ErrorState message={store.error} onRetry={reload} retrying={store.isLoading} />
          </LoadState>
        ) : (
          <View style={styles.skeleton}>
            <DetailSkeleton accessibilityLabel="Loading your profile" lead="profile" />
          </View>
        )}
        <View style={styles.stateFooter}>
          <LogOutGroup />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'right', 'left']} background="surface.background">
      <Page refreshing={store.pull.isPulling} onRefresh={pull}>
        {store.error ? <Notice message={store.error} /> : null}

        <ProfileHeader
          name={user?.fullName ?? profile.fullName}
          subtitle={providerDetails(profile)}
          stats={profileStats(profile)}
        />
        <AcceptingSwitch />

        <Section title="Work" titleVariant="overline">
          <ListGroup>
            <ListRow
              leadingIcon="location-outline"
              title="District"
              supporting={profile.area ?? NO_DISTRICT}
              actionLabel={profile.area ? 'Change' : 'Set'}
              accessibilityLabel={`District: ${profile.area ?? NO_DISTRICT}. ${profile.area ? 'Change' : 'Set'}`}
              onPress={() => router.push('/area')}
            />
            <ListRow
              leadingIcon="time-outline"
              title="Working hours"
              supporting={hoursSummary(store.workingHours ?? [])}
              actionLabel={store.hoursMissing ? 'Set' : 'Change'}
              accessibilityLabel={`Working hours: ${hoursSummary(store.workingHours ?? [])}. ${store.hoursMissing ? 'Set' : 'Change'}`}
              onPress={() => router.push('/hours')}
            />
          </ListGroup>
        </Section>

        <RateRows categories={profile.categories} />

        <Section title="About" titleVariant="overline">
          <ListGroup>
            <ListRow
              leadingIcon="person-outline"
              title={profile.bio ? 'About you' : 'Add a short intro'}
              supporting={profile.bio ?? 'Customers see it on your profile'}
              actionLabel={profile.bio ? 'Edit' : 'Add'}
              accessibilityLabel={
                profile.bio ? `About you: ${profile.bio}. Edit` : 'Add a short intro about you'
              }
              onPress={() => router.push('/about')}
            />
          </ListGroup>
        </Section>

        {user ? (
          <Section title="Details" titleVariant="overline">
            <ListGroup>
              <EmailRow email={user.email} />
              <PhoneRow phone={user.phone} />
              <EditDetailsRow href="/edit-profile" />
            </ListGroup>
          </Section>
        ) : null}

        {authStore.error ? <Notice message={authStore.error} /> : null}
        <LogOutGroup />
      </Page>
    </Screen>
  );
});

const styles = StyleSheet.create({
  // The skeleton from the top, Log out kept below it.
  skeleton: {
    flex: 1,
  },
  stateFooter: {
    padding: theme.spacing.lg,
  },
  section: {
    gap: theme.spacing.sm,
  },
});
