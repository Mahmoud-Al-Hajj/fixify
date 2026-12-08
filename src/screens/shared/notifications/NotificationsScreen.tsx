import { Stack, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconBadge } from '@/components/ui/IconBadge';
import { ListSectionHeader } from '@/components/ui/ListSectionHeader';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { RefreshControl } from '@/components/ui/RefreshControl';
import { Screen } from '@/components/ui/Screen';
import { Typography } from '@/components/ui/Typography';
import { ListSkeleton } from '@/screens/shared/pieces/ListSkeleton';
import { notificationsStore, type NotificationRow } from '@/stores/jobs/NotificationsStore';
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

// A list-wide action, at the end of the top app bar as in M3; shown while
// anything is unread.
const MarkAllReadButton = observer(function MarkAllReadButton() {
  const store = notificationsStore;
  if (!store.hasUnread) return null;
  return (
    <Button
      label="Mark all as read"
      onPress={markAllRead}
      variant="ghost"
      size="sm"
      disabled={store.isMarkingAll}
    />
  );
});

// Module-level, so the header's options keep one function across renders.
function headerRight() {
  return <MarkAllReadButton />;
}

// The notification feed, for both roles: what the other party did on your
// jobs, newest first under sticky day headings, each row opening that job and
// marked with an icon for what happened. No design frame exists, so it
// borrows the flat cards of the provider list (node 24:3300). Opening it
// marks nothing; a tapped row marks itself (its badge's dot goes), and "Mark
// all as read" shows while anything is unread. It refetches on every visit
// and on pull.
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
      <Stack.Screen options={{ headerRight }} />
      <SectionList
        sections={store.sections}
        keyExtractor={(row) => row.key}
        stickySectionHeadersEnabled
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={store.pull.isPulling} onRefresh={pull} />}
        ListHeaderComponent={
          <View style={styles.header}>
            {store.error ? <Notice message={store.error} /> : null}
            {store.markError ? <Notice message={store.markError} /> : null}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="notifications-outline"
            message="Nothing yet. Updates on your jobs will show here."
          />
        }
        renderSectionHeader={({ section }) => <ListSectionHeader title={section.title} />}
        renderItem={({ item }) => (
          <NotificationCard
            row={item}
            onPress={() => {
              void store.markOneRead(item.key);
              onOpenJob(item.requestId);
            }}
          />
        )}
        ItemSeparatorComponent={Separator}
      />
    </Screen>
  );
});

function Separator() {
  return <View style={styles.separator} />;
}

function NotificationCard({ row, onPress }: { row: NotificationRow; onPress: () => void }) {
  return (
    <Card
      variant="flat"
      onPress={onPress}
      accessibilityLabel={`${row.unread ? 'New. ' : ''}${row.text}. ${row.meta}. Open the job`}>
      <View style={styles.row}>
        <IconBadge name={row.icon} tone={row.tone} dot={row.unread} />
        <View style={styles.text}>
          <Typography variant={row.unread ? 'label' : 'body'} color="text.heading">
            {row.text}
          </Typography>
          <Typography variant="bodySmall" color="textMuted.default">
            {row.meta}
          </Typography>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
  },
  // With the first day heading's own top padding, the page's lg.
  header: {
    paddingTop: theme.spacing.sm,
    gap: theme.spacing.md,
  },
  separator: {
    height: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  text: {
    flex: 1,
    gap: theme.spacing.xs,
  },
});
