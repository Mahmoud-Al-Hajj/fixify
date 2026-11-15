import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NotificationBell, type NotificationBellProps } from './NotificationBell';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface HeaderBandProps {
  title: string;
  subtitle?: string;
  // Left out, no bell. It sits at the right of the title.
  bell?: NotificationBellProps;
}

// The deep-blue band at the top of a main screen, as on Home (Figma node
// 32:5579, "Top blue frame"), for screens that have a title, an optional
// subtitle and bell rather than Home's search field. It runs under the status
// bar, so the screen leaves out its top edge and sets light status bar icons
// while focused.
export function HeaderBand({ title, subtitle, bell }: HeaderBandProps) {
  const insets = useSafeAreaInsets();

  return (
    // The inset is per device, so it can't live in the stylesheet.
    <View style={[styles.band, { paddingTop: insets.top + theme.spacing.md }]}>
      <View style={styles.top}>
        <View style={styles.titles}>
          {/* The screen's title, announced as a heading; the subtitle is not. */}
          <View accessibilityRole="header" accessible>
            <Typography variant="headline" color="text.inverse">
              {title}
            </Typography>
          </View>
          {subtitle ? (
            <Typography variant="body" color="primary.tint">
              {subtitle}
            </Typography>
          ) : null}
        </View>
        {bell ? <NotificationBell {...bell} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: theme.colors.primary.deep,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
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
});
