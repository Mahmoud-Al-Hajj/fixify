import { observer } from 'mobx-react-lite';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Typography } from '@/components/ui/Typography';
import { authStore } from '@/stores/AuthStore';
import { theme } from '@/theme/theme';

export const CustomerHomeScreen = observer(function CustomerHomeScreen() {
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={authStore.isRefreshing}
            onRefresh={() => authStore.refreshUser()}
          />
        }>
        <Typography variant="heading2" color="text.secondary">
          {authStore.user?.fullName}
        </Typography>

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
    gap: theme.spacing.md,
  },
});
