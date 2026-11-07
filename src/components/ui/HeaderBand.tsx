import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NotificationBell, type NotificationBellProps } from './NotificationBell';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface HeaderBandStat {
  value: string;
  label: string;
}

export interface HeaderBandProps {
  title: string;
  subtitle?: string;
  // Left out when empty.
  stats?: readonly HeaderBandStat[];
  // Left out, no bell. It sits at the right of the title.
  bell?: NotificationBellProps;
}

// The deep-blue band at the top of a main screen, as on Home (Figma node
// 32:5579, "Top blue frame"), for screens that have a title and a few figures
// rather than Home's search field. It runs under the status bar, so the
// screen leaves out its top edge and sets light status bar icons while
// focused.
export function HeaderBand({ title, subtitle, stats = [], bell }: HeaderBandProps) {
  const insets = useSafeAreaInsets();

  return (
    // The inset is per device, so it can't live in the stylesheet.
    <View style={[styles.band, { paddingTop: insets.top + theme.spacing.md }]}>
      <View style={styles.top}>
        <View style={styles.titles}>
          <Typography variant="heading2" color="text.inverse">
            {title}
          </Typography>
          {subtitle ? (
            <Typography variant="bodyM" color="primary.tint">
              {subtitle}
            </Typography>
          ) : null}
        </View>
        {bell ? <NotificationBell {...bell} /> : null}
      </View>

      {stats.length > 0 ? (
        <View style={styles.stats}>
          {stats.map((stat) => (
            <View key={stat.label} style={styles.stat}>
              <Typography variant="heading4" color="text.inverse">
                {stat.value}
              </Typography>
              <Typography variant="captionM" color="primary.tint">
                {stat.label}
              </Typography>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: theme.colors.primary.deep,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  titles: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  // Wraps rather than overflowing at a large font scale.
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: theme.spacing.xl,
    rowGap: theme.spacing.md,
  },
  stat: {
    gap: theme.spacing.xs,
  },
});
