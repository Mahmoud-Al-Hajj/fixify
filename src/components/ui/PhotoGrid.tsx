import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PhotoViewer, type PhotoSource } from './PhotoViewer';
import { theme } from '@/theme/theme';

export interface PhotoGridPhoto {
  key: string;
  source: PhotoSource;
}

export interface PhotoGridProps {
  photos: readonly PhotoGridPhoto[];
}

// Photo thumbnails that wrap onto new rows: a chat message's photos, and a
// job's before and after photos. Tapping one opens it full screen. Which one
// is open is view state only, so it stays here rather than in a store.
export function PhotoGrid({ photos }: PhotoGridProps) {
  const [open, setOpen] = useState<PhotoSource | null>(null);
  return (
    <View style={styles.grid}>
      {photos.map((photo, index) => (
        <Pressable
          key={photo.key}
          onPress={() => setOpen(photo.source)}
          accessibilityRole="imagebutton"
          accessibilityLabel={`Photo ${index + 1} of ${photos.length}. Open full screen`}>
          <Image source={photo.source} style={styles.photo} contentFit="cover" />
        </Pressable>
      ))}
      <PhotoViewer source={open} onClose={() => setOpen(null)} />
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
