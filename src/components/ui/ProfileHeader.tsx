import { StyleSheet, View } from 'react-native';

import { Avatar } from './Avatar';
import { Icon, type IconName } from './Icon';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface ProfileStat {
  value: string;
  label: string;
  icon?: IconName;
}

export interface ProfileHeaderProps {
  name: string;
  subtitle: string | null;
  // Left out when empty.
  stats: readonly ProfileStat[];
}

// The white card at the top of a profile (node 24:6002): initials, name, a
// subtitle and a row of figures with their labels. A hairline edge instead
// of the design's shadow, as the flat Card (V11).
export function ProfileHeader({ name, subtitle, stats }: ProfileHeaderProps) {
  return (
    <View style={styles.card}>
      <View style={styles.identity}>
        <Avatar name={name} size="lg" />
        <View style={styles.names}>
          <Typography variant="heading4" color="text.heading" align="center">
            {name}
          </Typography>
          {subtitle ? (
            <Typography variant="captionL" color="secondary.ink" align="center">
              {subtitle}
            </Typography>
          ) : null}
        </View>
      </View>

      {stats.length > 0 ? (
        <View style={styles.stats}>
          {stats.map((stat) => (
            <View key={stat.label} style={styles.stat}>
              <View style={styles.figure}>
                {stat.icon ? <Icon name={stat.icon} size="md" color="textMuted.strong" /> : null}
                <Typography variant="heading6Semibold" color="text.heading">
                  {stat.value}
                </Typography>
              </View>
              <Typography variant="captionM" color="textMuted.default">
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
  card: {
    paddingTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    gap: theme.spacing.lg,
    borderRadius: theme.radii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border.default,
    backgroundColor: theme.colors.surface.default,
  },
  identity: {
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  names: {
    alignSelf: 'stretch',
    gap: theme.spacing.xs,
  },
  // Wraps rather than overflowing at a large font scale.
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: theme.spacing.xl,
    rowGap: theme.spacing.md,
  },
  stat: {
    gap: theme.spacing.xs,
  },
  figure: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
});
