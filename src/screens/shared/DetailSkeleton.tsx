import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { theme } from '@/theme/theme';

export interface DetailSkeletonProps {
  // Read out once for the whole group, e.g. "Loading the job".
  accessibilityLabel: string;
  // The card the screen opens with: a profile header, or the job's summary.
  lead: 'profile' | 'summary';
}

const SECTIONS = ['first', 'second'];

// A job's or a profile's first load: the card the screen opens with, then two
// titled cards, where the real ones will be. One stop for a screen reader.
// Only before the first answer; a refetch keeps the screen's content.
export function DetailSkeleton({ accessibilityLabel, lead }: DetailSkeletonProps) {
  return (
    <View
      style={styles.content}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}>
      <Card variant="flat" entering="none">
        {lead === 'profile' ? (
          <View style={styles.profile}>
            <Skeleton shape="circle" size="lg" />
            <View style={styles.names}>
              <Skeleton shape="line" variant="heading4" width="long" align="center" />
              <Skeleton shape="line" variant="captionL" width="short" align="center" />
            </View>
          </View>
        ) : (
          <View style={styles.lines}>
            <View style={styles.person}>
              <Skeleton shape="circle" size="sm" />
              <View style={styles.grow}>
                <Skeleton shape="line" variant="bodyLMedium" width="long" />
              </View>
            </View>
            <Skeleton shape="line" variant="heading6Semibold" width="long" />
            <Skeleton shape="line" variant="bodyS" width="full" />
            <Skeleton shape="line" variant="bodyS" width="short" />
          </View>
        )}
      </Card>

      {SECTIONS.map((section) => (
        <View key={section} style={styles.lines}>
          <Skeleton shape="line" variant="heading6Semibold" width="short" />
          <Card variant="flat" entering="none">
            <View style={styles.lines}>
              <Skeleton shape="line" variant="bodyM" width="full" />
              <Skeleton shape="line" variant="bodyM" width="full" />
              <Skeleton shape="line" variant="bodyM" width="long" />
            </View>
          </Card>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  profile: {
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  names: {
    alignSelf: 'stretch',
    gap: theme.spacing.xs,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  grow: {
    flex: 1,
  },
  lines: {
    gap: theme.spacing.sm,
  },
});
