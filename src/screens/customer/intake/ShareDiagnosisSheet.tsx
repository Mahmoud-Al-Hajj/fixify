import { observer } from 'mobx-react-lite';
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ListGroup } from '@/components/ui/ListGroup';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { diagnosisShareStore } from '@/stores/intake/DiagnosisShareStore';
import { intakeStore } from '@/stores/intake/IntakeStore';
import { theme } from '@/theme/theme';

import { DiagnosisShareCard } from './DiagnosisShareCard';

// Shares the intake's diagnosis as an image of the card it previews, the
// customer's photo only when they turn it on. The preview scrolls at a
// large font; Share stays in reach under it.
export const ShareDiagnosisSheet = observer(function ShareDiagnosisSheet() {
  const share = diagnosisShareStore;
  const { diagnosis } = intakeStore;
  const { photo, previewLabel } = share;
  const previewRef = useRef<View>(null);

  return (
    <Sheet
      visible={share.isOpen}
      onClose={() => share.close()}
      title="Share the diagnosis"
      scrollable
      footer={
        <View style={styles.footer}>
          <Button
            label="Share"
            fullWidth
            disabled={!share.canSubmit}
            loading={share.isSharing}
            onPress={() => void share.share(previewRef)}
          />
          {share.error ? <Notice message={share.error} /> : null}
        </View>
      }>
      {diagnosis !== null && previewLabel !== null ? (
        <DiagnosisShareCard
          diagnosis={diagnosis}
          photo={
            photo !== null && share.includePhoto
              ? {
                  source: intakeStore.photoSource(photo.url),
                  isLoaded: share.isPhotoLoaded,
                  onLoad: () => share.photoLoaded(),
                  onError: () => share.photoFailed(),
                }
              : null
          }
          previewRef={previewRef}
          accessibilityLabel={previewLabel}
        />
      ) : null}
      {photo !== null ? (
        <ListGroup>
          <SwitchRow
            label="Include your photo"
            supporting="It shows the inside of your home"
            value={share.includePhoto}
            disabled={share.isSharing}
            onValueChange={() => share.togglePhoto()}
          />
        </ListGroup>
      ) : null}
      {share.photoError ? <Notice message={share.photoError} /> : null}
    </Sheet>
  );
});

const styles = StyleSheet.create({
  footer: {
    gap: theme.spacing.sm,
  },
});
