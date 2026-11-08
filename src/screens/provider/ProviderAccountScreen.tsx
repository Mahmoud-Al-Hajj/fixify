import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import type { OfferedCategory, ProviderDetails } from '@/api/providers';
import { Avatar } from '@/components/ui/Avatar';
import { BrandCard } from '@/components/ui/BrandCard';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { StatusStamp } from '@/components/ui/StatusStamp';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Tag } from '@/components/ui/Tag';
import { Typography } from '@/components/ui/Typography';
import { formatPrice } from '@/lib/price';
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

// "6 yrs", "1 yr", "<1 yr".
function years(count: number): string {
  if (count === 0) return '<1 yr';
  return `${count} ${count === 1 ? 'yr' : 'yrs'}`;
}

interface StatProps {
  value: string;
  label: string;
  star?: boolean;
}

function Stat({ value, label, star = false }: StatProps) {
  return (
    <View style={styles.stat}>
      <View style={styles.figure}>
        <Typography variant="heading2" color="text.inverse">
          {value}
        </Typography>
        {star ? <Icon name="star" size="md" color="text.inverse" /> : null}
      </View>
      <Typography variant="captionM" color="primary.tint">
        {label}
      </Typography>
    </View>
  );
}

// The provider's card: their status, who they are, their trades, and their
// rating, reviews and years. Display only; the switch below changes the status.
const ProfileCard = observer(function ProfileCard({ profile }: { profile: ProviderDetails }) {
  const { count } = profile.rating;
  const average = ratedAverage(profile.rating);
  const rated = average !== null;
  const stats = (
    <View style={styles.stats}>
      <Stat value={rated ? formatRating(average) : 'New'} label="Rating" star={rated} />
      <Stat value={String(count)} label="Reviews" />
      {profile.yearsExperience !== null ? (
        <Stat value={years(profile.yearsExperience)} label="Experience" />
      ) : null}
    </View>
  );

  return (
    <BrandCard footer={stats}>
      <View style={styles.cardTop}>
        <Typography variant="overline" color="primary.tint">
          Fixify profile
        </Typography>
        <StatusStamp
          tone={profile.isAccepting ? 'open' : 'closed'}
          label={profile.isAccepting ? 'Open for jobs' : 'Closed'}
        />
      </View>
      <View style={styles.identity}>
        <Avatar name={profile.fullName} size="xlm" variant="inverse" shape="rounded" />
        <View style={styles.names}>
          <Typography variant="display" color="text.inverse">
            {profile.fullName}
          </Typography>
          {profile.area ? (
            <Typography variant="bodyM" color="primary.tint">
              {profile.area}
            </Typography>
          ) : null}
        </View>
      </View>
      {profile.categories.length > 0 ? (
        <View style={styles.tags}>
          {profile.categories.map((category) => (
            <Tag key={category.id} label={category.name} />
          ))}
        </View>
      ) : null}
    </BrandCard>
  );
});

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

// The base rate for each trade, one row each. Display only: no screen edits a
// rate, so a trade without one just says so.
function RateRows({ categories }: { categories: OfferedCategory[] }) {
  if (categories.length === 0) return null;
  return (
    <View style={styles.section}>
      <Typography variant="overline" color="textMuted.default">
        Rates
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
// "Your profile". Built to "P2 · Pro badge" without its preview row and
// decorative ring. Read from their own GET /providers/:id through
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

        <ProfileCard profile={profile} />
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
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  names: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  stats: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  stat: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  figure: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
});
