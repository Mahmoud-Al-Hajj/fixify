import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Typography } from '@/components/ui/Typography';
import { confirmLogout } from '@/screens/shared/confirmLogout';
import { authStore } from '@/stores/AuthStore';
import { districtStore } from '@/stores/DistrictStore';
import { theme } from '@/theme/theme';

// Direction "C · Personal hub" (Mahmoud's design canvas, "C · Now"): no band,
// the name as the page's heading beside a filled avatar, then the details as
// one list group and Log out in a group of its own. The status bar keeps the
// app's dark icons on the gray page; the banded tabs reset to dark when they
// lose focus. The details come from the signed-in user and refresh on pull;
// the search district is the one Home searches in, kept on the phone.
export const AccountScreen = observer(function AccountScreen() {
  const user = authStore.user;
  const district = districtStore.selected;

  return (
    <Screen edges={['top', 'right', 'left']} background="surface.background">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={authStore.isRefreshing}
            onRefresh={() => authStore.refreshUser()}
          />
        }>
        {authStore.error ? <Notice message={authStore.error} /> : null}

        {user ? (
          <>
            <View style={styles.header}>
              <View style={styles.names}>
                <Typography variant="captionM" color="textMuted.default">
                  Account
                </Typography>
                <Typography variant="display" color="text.heading">
                  {user.fullName}
                </Typography>
              </View>
              <Avatar name={user.fullName} size="xlm" variant="filled" />
            </View>

            <View style={styles.section}>
              <Typography variant="overline" color="textMuted.default">
                Details
              </Typography>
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
                {districtStore.isHydrated ? (
                  <ListRow
                    leadingIcon="location-outline"
                    title={district ?? 'Not chosen'}
                    supporting="Search district"
                    actionLabel={district ? 'Change' : 'Choose'}
                    accessibilityLabel={
                      district
                        ? `Search district: ${district}. Change`
                        : 'Search district: not chosen. Choose'
                    }
                    onPress={() => router.push('/district')}
                  />
                ) : null}
                <ListRow
                  leadingIcon="create-outline"
                  title="Edit name and phone"
                  accessibilityLabel="Edit name and phone"
                  onPress={() => router.push('/edit-details')}
                />
              </ListGroup>
            </View>
          </>
        ) : null}

        <ListGroup>
          <ListRow
            leadingIcon="log-out-outline"
            title="Log out"
            tone="destructive"
            accessibilityLabel="Log out"
            onPress={confirmLogout}
          />
        </ListGroup>
      </ScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  names: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  section: {
    gap: theme.spacing.sm,
  },
});
