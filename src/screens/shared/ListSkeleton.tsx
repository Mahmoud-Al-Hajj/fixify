import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { theme } from '@/theme/theme';

export interface ListSkeletonProps {
  // Read out once for the whole group, e.g. "Loading your jobs".
  accessibilityLabel: string;
}

const CARDS = ['first', 'second', 'third'];

// A list's first load: three flat cards in the list's own padding, each a
// circle and three lines, where the real cards will be. One stop for a screen
// reader. Only before the first answer; a refetch keeps the list on screen.
export function ListSkeleton({ accessibilityLabel }: ListSkeletonProps) {
  return (
    <View
      style={styles.list}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}>
      {CARDS.map((card) => (
        <Card key={card} variant="flat" entering="none">
          <View style={styles.card}>
            <Skeleton shape="circle" size="md" />
            <View style={styles.lines}>
              <Skeleton shape="line" variant="label" width="long" />
              <Skeleton shape="line" variant="bodySmall" width="full" />
              <Skeleton shape="line" variant="bodySmall" width="short" />
            </View>
          </View>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  card: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  lines: {
    flex: 1,
    gap: theme.spacing.xs,
  },
});
