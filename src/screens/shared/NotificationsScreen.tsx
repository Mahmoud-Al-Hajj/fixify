import { useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Typography } from '@/components/ui/Typography';
import { ListSkeleton } from '@/screens/shared/ListSkeleton';
import { notificationsStore, type NotificationRow } from '@/stores/NotificationsStore';
import { theme } from '@/theme/theme';

export interface NotificationsScreenProps {
  // The role's own job screen: /jobs/<id> or /requests/<id>.
  onOpenJob: (requestId: string) => void;
}

function reload(): void {
  void notificationsStore.load();
}

// Its spinner shows only on a pull, not on the refetch every visit sends.
function pull(): Promise<void> {
  return notificationsStore.pull.run(() => notificationsStore.load());
}

function markAllRead(): void {
  void notificationsStore.markAllRead();
}

// The notification feed, for both roles: what the other party did on your
// jobs, newest first, each row opening that job. No design frame exists, so
// it borrows the flat cards of the provider list (node 24:3300). Opening it
// marks nothing; a tapped row marks itself, and "Mark all as read" shows while
// anything is unread. It refetches on every visit and on pull.
export const NotificationsScreen = observer(function NotificationsScreen({
  onOpenJob,
}: NotificationsScreenProps) {
  useFocusEffect(useCallback(reload, []));

  const store = notificationsStore;

  if (!store.hasLoaded) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        {store.error ? (
          <LoadState>
            <ErrorState message={store.error} onRetry={reload} retrying={store.isLoading} />
          </LoadState>
        ) : (
          <ListSkeleton accessibilityLabel="Loading notifications" />
        )}
      </Screen>
    );
  }

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={store.pull.isPulling} onRefresh={pull} />}>
        {store.error ? <Notice message={store.error} /> : null}
        {store.markError ? <Notice message={store.markError} /> : null}
        {store.hasUnread ? (
          <Button
            label="Mark all as read"
            onPress={markAllRead}
            variant="ghost"
            size="sm"
            disabled={store.isMarkingAll}
          />
        ) : null}

        {store.isEmpty ? (
          <EmptyState
            icon="notifications-outline"
            message="Nothing yet. Updates on your jobs will show here."
          />
        ) : (
          <View style={styles.list}>
            {store.rows.map((row) => (
              <NotificationCard
                key={row.key}
                row={row}
                onPress={() => {
                  void store.markOneRead(row.key);
                  onOpenJob(row.requestId);
                }}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
});

function NotificationCard({ row, onPress }: { row: NotificationRow; onPress: () => void }) {
  return (
    <Card
      variant="flat"
      onPress={onPress}
      accessibilityLabel={`${row.unread ? 'New. ' : ''}${row.text}. ${row.meta}. Open the job`}>
      <View style={styles.row}>
        <View style={styles.text}>
          <Typography variant={row.unread ? 'bodyLMedium' : 'bodyL'} color="text.heading">
            {row.text}
          </Typography>
          <Typography variant="caption" color="textMuted.default">
            {row.meta}
          </Typography>
        </View>
        {row.unread ? <Icon name="ellipse" size="sm" color="status.success" /> : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  list: {
    gap: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  text: {
    flex: 1,
    gap: theme.spacing.xs,
  },
});
