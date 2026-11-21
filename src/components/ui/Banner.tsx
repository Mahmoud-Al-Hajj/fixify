import { Image, type ImageSource } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { RIPPLE_ON_LIGHT } from './ripple';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

// In front of the photo, so the press shows over it too.
const RIPPLE = { ...RIPPLE_ON_LIGHT, foreground: true };

// A small mark and name above the copy: who the banner speaks for.
export interface BannerLabel {
  text: string;
  icon: IconName;
}

// A banner that can be pressed must say what pressing it does.
export type BannerProps = {
  text: string;
  image: ImageSource | number;
  label?: BannerLabel;
  // A line under the copy.
  supporting?: string;
} & (
  | { onPress?: undefined; accessibilityLabel?: undefined; action?: undefined }
  | {
      onPress: () => void;
      accessibilityLabel: string;
      // What pressing does, in brand blue before the chevron ("Ask Fixify AI").
      action?: string;
    }
);

// A white card with copy beside a photo (Figma node 32:5579, "Discount
// banner"). The photo is decorative; the copy is read out. In Figma the photo
// rises above the card's top edge; here it stays inside. Pressable, it ripples
// and ends its copy with its action and a chevron (Home's way into the AI, UI
// pass 3 H1).
export function Banner({
  text,
  image,
  label,
  supporting,
  onPress,
  accessibilityLabel,
  action,
}: BannerProps) {
  const content = (
    <>
      <View style={styles.copy}>
        {label !== undefined ? (
          <View style={styles.row}>
            <Icon name={label.icon} size="sm" color="primary.default" />
            <Typography variant="labelSmall" color="primary.default">
              {label.text}
            </Typography>
          </View>
        ) : null}
        <View style={styles.message}>
          <Typography variant="titleSmall" color="primary.ink">
            {text}
          </Typography>
          {supporting !== undefined ? (
            <Typography variant="bodySmall" color="textMuted.default">
              {supporting}
            </Typography>
          ) : null}
        </View>
        {onPress !== undefined ? (
          <View style={styles.row}>
            {action !== undefined ? (
              <Typography variant="labelSmall" color="primary.default">
                {action}
              </Typography>
            ) : null}
            <Icon name="chevron-forward" size="sm" color="primary.default" />
          </View>
        ) : null}
      </View>
      <Image
        source={image}
        style={styles.image}
        contentFit="contain"
        contentPosition="bottom right"
        accessible={false}
      />
    </>
  );

  if (onPress === undefined) return <View style={styles.card}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      android_ripple={RIPPLE}
      style={styles.card}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    minHeight: theme.banner.height,
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.surface.default,
    overflow: 'hidden',
  },
  copy: {
    flex: 1,
    justifyContent: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
    paddingLeft: theme.spacing.md,
    paddingRight: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  message: {
    gap: theme.spacing.xs,
  },
  // A fixed size at the card's foot: stretched to the card's height, it
  // widened as the copy wrapped and squeezed the copy into more lines.
  image: {
    alignSelf: 'flex-end',
    height: theme.banner.height,
    aspectRatio: theme.banner.imageAspectRatio,
  },
});
