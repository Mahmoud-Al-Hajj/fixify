import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from './Icon';
import { NotificationBell, type NotificationBellProps } from './NotificationBell';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface HeroHeaderProps {
  // null hides the location, e.g. while the saved district is still loading.
  location: string | null;
  locationAccessibilityLabel: string;
  onLocationPress: () => void;
  title: string;
  fieldPlaceholder: string;
  fieldAccessibilityLabel: string;
  onFieldPress: () => void;
  // Left out, no bell.
  bell?: NotificationBellProps;
}

// The blue band at the top of Home (Figma node 32:5579, "Top blue frame"):
// the location and the notifications bell, a title and a pill-shaped field
// that opens the next screen rather than taking text. It runs under the status
// bar, so the screen leaves out its top edge.
export function HeroHeader({
  location,
  locationAccessibilityLabel,
  onLocationPress,
  title,
  fieldPlaceholder,
  fieldAccessibilityLabel,
  onFieldPress,
  bell,
}: HeroHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    // The inset is per device, so it can't live in the stylesheet.
    <View style={[styles.band, { paddingTop: insets.top + theme.spacing.md }]}>
      {location !== null || bell ? (
        <View style={styles.top}>
          {location !== null ? (
            <Pressable
              onPress={onLocationPress}
              accessibilityRole="button"
              accessibilityLabel={locationAccessibilityLabel}
              style={({ pressed }) => [styles.location, pressed && styles.pressed]}>
              <Icon name="location-outline" size="lg" color="text.inverse" />
              <Typography variant="bodyM" color="text.inverse">
                {location}
              </Typography>
            </Pressable>
          ) : null}
          {bell ? (
            <View style={styles.end}>
              <NotificationBell {...bell} />
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.search}>
        <Typography variant="heading4" color="text.inverse">
          {title}
        </Typography>
        <Pressable
          onPress={onFieldPress}
          accessibilityRole="button"
          accessibilityLabel={fieldAccessibilityLabel}
          style={({ pressed }) => [styles.field, pressed && styles.pressed]}>
          {/* Darker than the design's placeholder gray, which fails AA on white. */}
          <Icon name="sparkles-outline" size="lg" color="textMuted.default" />
          <Typography variant="captionL" color="textMuted.default">
            {fieldPlaceholder}
          </Typography>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: theme.colors.primary.deep,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    gap: theme.spacing.lg,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  // Keeps the bell at the right while the location is hidden.
  end: {
    marginLeft: 'auto',
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: theme.spacing.xs,
    minHeight: 44, // minimum touch target — a platform constant, not a design token
  },
  search: {
    gap: theme.spacing.sm,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: theme.fieldHeight,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.full,
    borderWidth: 1,
    borderColor: theme.colors.surface.subtle,
    backgroundColor: theme.colors.surface.default,
  },
  pressed: {
    opacity: 0.8,
  },
});
