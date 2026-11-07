import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface BannerProps {
  text: string;
  image: ImageSource | number;
}

// A white card with a line of copy beside a photo (Figma node 32:5579,
// "Discount banner"). Decorative: the copy is read out, the photo is not. In
// Figma the photo rises above the card's top edge; here it stays inside.
export function Banner({ text, image }: BannerProps) {
  return (
    <View style={styles.card}>
      <View style={styles.copy}>
        <Typography variant="bodyLMedium" color="primary.ink">
          {text}
        </Typography>
      </View>
      <Image
        source={image}
        style={styles.image}
        contentFit="contain"
        contentPosition="bottom right"
        accessible={false}
      />
    </View>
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
    paddingLeft: theme.spacing.md,
  },
  // Stretched to the card's height, which grows with large text.
  image: {
    alignSelf: 'stretch',
    aspectRatio: theme.banner.imageAspectRatio,
  },
});
