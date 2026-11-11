import { StyleSheet, View } from 'react-native';

import type { RequestPhoto } from '@/api/requests';
import { PhotoGrid } from '@/components/ui/PhotoGrid';
import { Typography } from '@/components/ui/Typography';
import { PHOTO_KIND, type PhotoKind } from '@/lib/enums';
import { theme } from '@/theme/theme';

export interface JobPhotoGroupsProps {
  photosByKind: Record<PhotoKind, RequestPhoto[]>;
  // An image source carrying the token, built for each render.
  photoSource: (url: string) => { uri: string; headers: Record<string, string> };
}

const GROUPS: readonly { kind: PhotoKind; label: string }[] = [
  { kind: PHOTO_KIND.BEFORE, label: 'Before' },
  { kind: PHOTO_KIND.AFTER, label: 'After' },
  { kind: PHOTO_KIND.EXTRA, label: 'More' },
];

// A job's photos from its provider, under Before, After and More, leaving out
// a kind with none. On both sides' job screens.
export function JobPhotoGroups({ photosByKind, photoSource }: JobPhotoGroupsProps) {
  return (
    <View style={styles.groups}>
      {GROUPS.filter(({ kind }) => photosByKind[kind].length > 0).map(({ kind, label }) => (
        <View key={kind} style={styles.group}>
          <Typography variant="labelSmall" color="text.heading">
            {label}
          </Typography>
          <PhotoGrid
            photos={photosByKind[kind].map((photo) => ({
              key: photo.id,
              source: photoSource(photo.url),
            }))}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: {
    gap: theme.spacing.md,
  },
  group: {
    gap: theme.spacing.xs,
  },
});
