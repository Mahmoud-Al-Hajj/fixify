import { StyleSheet, View } from 'react-native';

import type { RequestPhoto } from '@/api/requests';
import { PhotoCompare } from '@/components/ui/PhotoCompare';
import { PhotoGrid } from '@/components/ui/PhotoGrid';
import { Typography } from '@/components/ui/Typography';
import { PHOTO_KIND, type PhotoKind } from '@/lib/enums';
import { theme } from '@/theme/theme';

export interface JobPhotoGroupsProps {
  photosByKind: Record<PhotoKind, RequestPhoto[]>;
  // The before and after pair shown over each other, once both exist.
  comparePair: { before: RequestPhoto; after: RequestPhoto } | null;
  // An image source carrying the token, built for each render.
  photoSource: (url: string) => { uri: string; headers: Record<string, string> };
}

const GROUPS: readonly { kind: PhotoKind; label: string }[] = [
  { kind: PHOTO_KIND.BEFORE, label: 'Before' },
  { kind: PHOTO_KIND.AFTER, label: 'After' },
  { kind: PHOTO_KIND.EXTRA, label: 'More' },
];

// A job's photos from its provider: the before and after pair to compare,
// then every photo under Before, After and More, leaving out a kind with
// none. On both sides' job screens.
export function JobPhotoGroups({ photosByKind, comparePair, photoSource }: JobPhotoGroupsProps) {
  return (
    <View style={styles.groups}>
      {comparePair !== null ? (
        <View style={styles.group}>
          <Typography variant="labelSmall" color="text.heading">
            Before and after
          </Typography>
          <PhotoCompare
            before={photoSource(comparePair.before.url)}
            after={photoSource(comparePair.after.url)}
            accessibilityLabel="Before and after photos"
          />
        </View>
      ) : null}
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
