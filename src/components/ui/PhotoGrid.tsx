import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PhotoViewer, type PhotoSource } from './PhotoViewer';
import { theme } from '@/theme/theme';

export interface PhotoGridPhoto {
  key: string;
  source: PhotoSource;
}

// fill: square tiles in rows of PHOTO_COLUMNS that span the column, so every
// row lines up with the edges and the buttons under it (a job's photos).
// inline: fixed thumbnails that wrap, for a bubble that sizes to its content
// (a chat message's photos).
export type PhotoGridVariant = 'fill' | 'inline';

export interface PhotoGridProps {
  photos: readonly PhotoGridPhoto[];
  variant?: PhotoGridVariant;
}

const PHOTO_COLUMNS = 3;

function rowsOf<T>(items: readonly T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size));
  return rows;
}

// A set of photos. Tapping one opens it full screen. Which one is open is view
// state only, so it stays here rather than in a store.
export function PhotoGrid({ photos, variant = 'fill' }: PhotoGridProps) {
  const [open, setOpen] = useState<PhotoSource | null>(null);
  const fill = variant === 'fill';
  const tile = (photo: PhotoGridPhoto, index: number) => (
    <Pressable
      key={photo.key}
      onPress={() => setOpen(photo.source)}
      accessibilityRole="imagebutton"
      accessibilityLabel={`Photo ${index + 1} of ${photos.length}. Open full screen`}
      style={fill ? styles.cell : undefined}>
      <Image
        source={photo.source}
        style={fill ? styles.fillPhoto : styles.inlinePhoto}
        contentFit="cover"
      />
    </Pressable>
  );
  const viewer = <PhotoViewer source={open} onClose={() => setOpen(null)} />;

  if (!fill) {
    return (
      <View style={styles.inline}>
        {photos.map(tile)}
        {viewer}
      </View>
    );
  }
  return (
    <View style={styles.rows}>
      {rowsOf(photos, PHOTO_COLUMNS).map((row, r) => (
        <View key={row[0].key} style={styles.row}>
          {row.map((photo, c) => tile(photo, r * PHOTO_COLUMNS + c))}
          {/* Empty cells keep a short last row on the columns above it. */}
          {Array.from({ length: PHOTO_COLUMNS - row.length }, (_, i) => (
            <View key={`empty-${i}`} style={styles.cell} />
          ))}
        </View>
      ))}
      {viewer}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: {
    gap: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
  },
  fillPhoto: {
    flex: 1,
    borderRadius: theme.radii.sm,
  },
  inline: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  inlinePhoto: {
    width: theme.photoThumbnail,
    height: theme.photoThumbnail,
    borderRadius: theme.radii.sm,
  },
});
