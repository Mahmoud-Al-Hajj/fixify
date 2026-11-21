import { observer } from 'mobx-react-lite';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Notice } from '@/components/ui/Notice';
import { Section } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { Typography } from '@/components/ui/Typography';
import { PHOTO_KIND, type PhotoKind } from '@/lib/enums';
import { JobPhotoGroups } from '@/screens/shared/JobPhotoGroups';
import { jobPhotosStore, MAX_JOB_PHOTOS } from '@/stores/JobPhotosStore';
import { theme } from '@/theme/theme';

const ADD_PHOTO_KINDS = [PHOTO_KIND.BEFORE, PHOTO_KIND.AFTER] as const;

const PHOTO_KIND_NAMES: Record<PhotoKind, string> = {
  [PHOTO_KIND.BEFORE]: 'before',
  [PHOTO_KIND.AFTER]: 'after',
  [PHOTO_KIND.EXTRA]: 'extra',
};

// Where a new batch comes from, in a sheet in thumb reach, as M3 lists a few
// actions (approved 2026-11-14, step 3a).
const PhotoSourceSheet = observer(function PhotoSourceSheet() {
  const photos = jobPhotosStore;
  const kind = photos.sourceKind;
  return (
    <Sheet
      visible={kind !== null}
      onClose={() => photos.closeSource()}
      title={kind === null ? '' : `Add ${PHOTO_KIND_NAMES[kind]} photos`}>
      {kind !== null ? (
        <ListGroup>
          <ListRow
            leadingIcon="camera-outline"
            title="Take a photo"
            accessibilityLabel="Take a photo"
            onPress={() => void photos.addFromCamera(kind)}
          />
          <ListRow
            leadingIcon="images-outline"
            title="Choose from library"
            accessibilityLabel="Choose from library"
            onPress={() => void photos.addFromLibrary(kind)}
          />
        </ListGroup>
      ) : null}
    </Sheet>
  );
});

export interface JobPhotosSectionProps {
  // False once the job record above shows the before and after.
  showsCompare: boolean;
}

// The provider's before and after photos of the job, and adding more: one
// batch at a time, with one sending state.
export const JobPhotosSection = observer(function JobPhotosSection({
  showsCompare,
}: JobPhotosSectionProps) {
  const photos = jobPhotosStore;
  return (
    <Section title="Photos" variant="card">
      <PhotoSourceSheet />
      {photos.photos.length > 0 ? (
        <JobPhotoGroups
          photosByKind={photos.photosByKind}
          comparePair={showsCompare ? photos.comparePair : null}
          photoSource={(url) => photos.photoSource(url)}
        />
      ) : photos.isLoading ? (
        <Spinner accessibilityLabel="Loading the job's photos" />
      ) : photos.error !== null ? (
        // A failed load, not an empty one; pulling the job tries again.
        <Notice message={photos.error} />
      ) : (
        <Typography variant="body" color="textMuted.default">
          No photos yet. Show the customer the job before and after.
        </Typography>
      )}
      <View style={styles.photoActions}>
        {ADD_PHOTO_KINDS.map((kind) => (
          <View key={kind} style={styles.grow}>
            <Button
              label={`Add ${PHOTO_KIND_NAMES[kind]}`}
              variant="outlinePrimary"
              fullWidth
              loading={photos.sendingKind === kind}
              disabled={!photos.canAdd}
              onPress={() => photos.chooseSource(kind)}
            />
          </View>
        ))}
      </View>
      {photos.isFull ? (
        <Typography variant="body" color="textMuted.default" align="center">
          A job can hold up to {MAX_JOB_PHOTOS} photos.
        </Typography>
      ) : null}
      {photos.sendError ? <Notice message={photos.sendError} /> : null}
    </Section>
  );
});

const styles = StyleSheet.create({
  photoActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  grow: {
    flex: 1,
  },
});
