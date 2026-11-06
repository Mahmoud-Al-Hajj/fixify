import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
}

// The deep-blue band at the top of a main screen, as on Home (Figma node
// 32:5579, "Top blue frame"), for screens that have a title and a few figures
// rather than Home's search field. It runs under the status bar, so the
// screen leaves out its top edge and sets light status bar icons while
// focused.
export function HeaderBand({ title, subtitle, stats = [] }: HeaderBandProps) {
  const insets = useSafeAreaInsets();

  return (
    // The inset is per device, so it can't live in the stylesheet.
    <View style={[styles.band, { paddingTop: insets.top + theme.spacing.md }]}>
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
  titles: {
    gap: theme.spacing.xs,
  },
  stats: {
    flexDirection: 'row',
    gap: theme.spacing.xl,
  },
  stat: {
    gap: theme.spacing.xs,
  },
});
