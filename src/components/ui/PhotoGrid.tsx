import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { theme } from '@/theme/theme';

export interface PhotoGridPhoto {
  key: string;
  source: { uri: string; headers?: Record<string, string> };
}

export interface PhotoGridProps {
  photos: readonly PhotoGridPhoto[];
}

// Photo thumbnails that wrap onto new rows: a chat message's photos, and a
// job's before and after photos.
export function PhotoGrid({ photos }: PhotoGridProps) {
  return (
    <View style={styles.grid}>
      {photos.map((photo, index) => (
        <Image
          key={photo.key}
          source={photo.source}
          style={styles.photo}
          contentFit="cover"
          accessibilityLabel={`Photo ${index + 1} of ${photos.length}`}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  photo: {
    width: theme.photoThumbnail,
    height: theme.photoThumbnail,
    borderRadius: theme.radii.sm,
  },
});
