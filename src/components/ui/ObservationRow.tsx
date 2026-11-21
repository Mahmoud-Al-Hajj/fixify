import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { PhotoViewer, type PhotoSource, type PhotoViewerBox } from './PhotoViewer';
import { Typography } from './Typography';
import { theme } from '@/theme/theme';

export interface ObservationSpot {
  source: PhotoSource;
  box: PhotoViewerBox;
  // Over the photo, above the text: what the mark is.
  captionLabel: string;
  // Read after the text by TalkBack: what tapping shows.
  hint: string;
}

export interface ObservationRowProps {
  icon: IconName;
  text: string;
  // Where in a photo it was seen; without one, the row is text only.
  spot?: ObservationSpot;
}

// One thing noticed: an icon before the text. Seen in a photo, the row is a
// button with "See in photo" under the text, opening the photo with the spot
// marked. Whether the photo is open is view state only, as PhotoGrid's.
export function ObservationRow({ icon, text, spot }: ObservationRowProps) {
  const [isOpen, setOpen] = useState(false);
  const content = (
    <>
      {/* As tall as the first line, so a wrapped text keeps the icon beside
          its start. */}
      <View style={styles.icon}>
        <Icon name={icon} size="sm" color="textMuted.subtle" />
      </View>
      <View style={styles.text}>
        <Typography variant="body" color="text.heading">
          {text}
        </Typography>
        {spot !== undefined ? (
          <View style={styles.action}>
            <Icon name="image-outline" size="sm" color="primary.default" />
            <Typography variant="labelSmall" color="primary.default">
              See in photo
            </Typography>
          </View>
        ) : null}
      </View>
    </>
  );
  if (spot === undefined) return <View style={styles.row}>{content}</View>;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${text}. ${spot.hint}`}
        style={[styles.row, styles.pressable]}>
        {content}
      </Pressable>
      <PhotoViewer
        source={isOpen ? spot.source : null}
        onClose={() => setOpen(false)}
        box={spot.box}
        caption={{ label: spot.captionLabel, text }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
  },
  pressable: {
    minHeight: theme.touchTarget,
  },
  icon: {
    height: theme.lineHeights.body,
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
});
