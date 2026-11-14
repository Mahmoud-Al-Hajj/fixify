import { StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { theme } from '@/theme/theme';

export interface ListSectionHeaderProps {
  title: string;
}

// The heading over one group of a SectionList (a day in the notification
// feed): an overline on the page background, opaque so a sticky header hides
// the rows scrolling under it, announced as a heading.
export function ListSectionHeader({ title }: ListSectionHeaderProps) {
  return (
    <View style={styles.header} accessibilityRole="header" accessible>
      <Typography variant="overline" color="textMuted.default">
        {title}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: theme.colors.surface.background,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
});
