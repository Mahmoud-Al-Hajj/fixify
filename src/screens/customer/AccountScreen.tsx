import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { HeaderBand } from '@/components/ui/HeaderBand';
import { Screen } from '@/components/ui/Screen';
import { Typography } from '@/components/ui/Typography';
import { authStore } from '@/stores/AuthStore';
import { theme } from '@/theme/theme';

// No Figma frame; it opens on the blue band like Home and My jobs, so the
// three tabs share one look. The details come from the signed-in user and
// refresh on pull.
export const AccountScreen = observer(function AccountScreen() {
  useFocusEffect(
    useCallback(() => {
      // Light icons on the blue band, only while this screen is showing.
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  const user = authStore.user;

  return (
    <Screen edges={['right', 'left']}>
      <HeaderBand title="Account" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={authStore.isRefreshing}
            onRefresh={() => authStore.refreshUser()}
          />
        }>
        {user ? (
          <View style={styles.details}>
            <View style={styles.field}>
              <Typography variant="caption" color="textMuted.default">
                Name
              </Typography>
              <Typography variant="bodyL">{user.fullName}</Typography>
            </View>
            <View style={styles.field}>
              <Typography variant="caption" color="textMuted.default">
                Email
              </Typography>
              <Typography variant="bodyL">{user.email}</Typography>
            </View>
            <View style={styles.field}>
              <Typography variant="caption" color="textMuted.default">
                Phone
              </Typography>
              <Typography variant="bodyL">{user.phone}</Typography>
            </View>
          </View>
        ) : null}

        {authStore.error ? (
          <Typography variant="captionS" color="status.error">
            {authStore.error}
          </Typography>
        ) : null}

        <Button label="Log out" variant="outline" onPress={() => authStore.logout()} fullWidth />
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
  details: {
    gap: theme.spacing.md,
  },
  field: {
    gap: theme.spacing.xs,
  },
});
