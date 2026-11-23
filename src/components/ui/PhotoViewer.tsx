import { Zoomable } from '@likashefqet/react-native-image-zoom';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from './Icon';
import { Typography } from './Typography';
import { resolveColor, theme } from '@/theme/theme';

export interface PhotoSource {
  uri: string;
  headers?: Record<string, string>;
}

// [ymin, xmin, ymax, xmax], 0–1000 of the photo's height and width, origin
// top-left.
export type PhotoViewerBox = readonly [number, number, number, number];

export interface PhotoViewerProps {
  // The photo shown full screen, or null when closed.
  source: PhotoSource | null;
  onClose: () => void;
  // An area marked on the photo, zooming with it.
  box?: PhotoViewerBox;
  // Under the photo: what the mark means, and what it marks.
  caption?: { label: string; text: string };
}

interface Size {
  width: number;
  height: number;
}

// Where the box falls on the photo as shown: contentFit contain centres the
// photo at its own aspect ratio inside the page.
function boxFrame(box: PhotoViewerBox, page: Size, photo: Size) {
  const scale = Math.min(page.width / photo.width, page.height / photo.height);
  const width = photo.width * scale;
  const height = photo.height * scale;
  const [ymin, xmin, ymax, xmax] = box;
  return {
    left: (page.width - width) / 2 + (xmin / 1000) * width,
    top: (page.height - height) / 2 + (ymin / 1000) * height,
    width: ((xmax - xmin) / 1000) * width,
    height: ((ymax - ymin) / 1000) * height,
  };
}

// One photo full screen on a dark page: pinch or double-tap to zoom, the
// close button or Android's back to leave. A Modal is a separate native
// window, so it needs its own gesture root.
export function PhotoViewer({ source, onClose, box, caption }: PhotoViewerProps) {
  const insets = useSafeAreaInsets();
  // Both known only once laid out and loaded; the box waits for them, so a
  // photo that fails to load shows no box.
  const [page, setPage] = useState<Size | null>(null);
  const [photo, setPhoto] = useState<Size | null>(null);
  const frame = box !== undefined && page && photo ? boxFrame(box, page, photo) : null;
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
            <View style={styles.photo} onLayout={({ nativeEvent }) => setPage(nativeEvent.layout)}>
              <Image
                source={source}
                style={styles.photo}
                contentFit="contain"
                onLoad={({ source: loaded }) => setPhoto(loaded)}
                accessibilityLabel={
                  box !== undefined
                    ? 'Photo, full screen, with an area marked. Pinch or double-tap to zoom'
                    : 'Photo, full screen. Pinch or double-tap to zoom'
                }
              />
              {/* Absolute because it lies over the photo: a dark ring round a
                  white one, seen on light and dark photos alike. */}
              {frame !== null ? (
                <View pointerEvents="none" style={[styles.boxOuter, frame]}>
                  <View style={styles.boxInner} />
                </View>
              ) : null}
            </View>
          </Zoomable>
        ) : null}
        {caption !== undefined ? (
          <View style={[styles.caption, { paddingBottom: insets.bottom + theme.spacing.md }]}>
            <Typography variant="labelSmall" color="text.inverse">
              {caption.label}
            </Typography>
            <Typography variant="body" color="text.inverse">
              {caption.text}
            </Typography>
          </View>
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
  boxOuter: {
    position: 'absolute',
    borderWidth: theme.photoBox.stroke,
    borderColor: resolveColor('surface.overlay'),
    borderRadius: theme.radii.sm,
  },
  boxInner: {
    flex: 1,
    borderWidth: theme.photoBox.stroke,
    borderColor: resolveColor('text.inverse'),
    borderRadius: theme.radii.sm,
  },
  // Absolute because it lies over the photo's lower edge.
  caption: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: theme.spacing.xs,
    paddingTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: resolveColor('surface.overlay'),
  },
  // Absolute because it overlaps the photo.
  close: {
    position: 'absolute',
    right: 0,
    padding: theme.spacing.md,
  },
});
