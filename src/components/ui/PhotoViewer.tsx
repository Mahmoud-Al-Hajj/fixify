import { Zoomable } from '@likashefqet/react-native-image-zoom';
import { Image } from 'expo-image';
import { Modal, Pressable, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from './Icon';
import { resolveColor, theme } from '@/theme/theme';

export interface PhotoSource {
  uri: string;
  headers?: Record<string, string>;
}

export interface PhotoViewerProps {
  // The photo shown full screen, or null when closed.
  source: PhotoSource | null;
  onClose: () => void;
}

// One photo full screen on a dark page: pinch or double-tap to zoom, the
// close button or Android's back to leave. A Modal is a separate native
// window, so it needs its own gesture root.
export function PhotoViewer({ source, onClose }: PhotoViewerProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={source !== null}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.page}>
        {source !== null ? (
          // expo-image, as the thumbnails: the library's own ImageZoom loads
          // through RN's Image, which showed nothing for these photos.
          <Zoomable isDoubleTapEnabled>
            <Image
              source={source}
              style={styles.photo}
              contentFit="contain"
              accessibilityLabel="Photo, full screen. Pinch or double-tap to zoom"
            />
          </Zoomable>
        ) : null}
        {/* Over the photo, top right; the inset is per device. */}
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close photo"
          style={[styles.close, { top: insets.top }]}>
          <Icon name="close" size="lg" color="text.inverse" />
        </Pressable>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: resolveColor('surface.inverse'),
  },
  photo: {
    flex: 1,
  },
  // Absolute because it overlaps the photo.
  close: {
    position: 'absolute',
    right: 0,
    padding: theme.spacing.md,
  },
});
