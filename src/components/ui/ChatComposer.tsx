import { Image } from 'expo-image';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { Icon, type IconName } from './Icon';
import { Typography } from './Typography';
import { resolveColor, resolveFontFamily, theme, type ColorPath } from '@/theme/theme';

export interface ChatComposerPhoto {
  key: string;
  uri: string;
}

export interface ChatComposerProps {
  value: string;
  onChangeText: (text: string) => void;
  photos: readonly ChatComposerPhoto[];
  onRemovePhoto: (key: string) => void;
  onPickPhotos: () => void;
  onTakePhoto: () => void;
  canAddPhotos: boolean;
  // Why the photo buttons are off, shown just above them.
  photoHint?: string;
  onSend: () => void;
  canSend: boolean;
  // While a message is sending, the input and photos are locked.
  sending: boolean;
  // Shown above the input.
  error?: string;
}

// The input grows with its text up to this many lines, then scrolls.
const MAX_ROWS = 5;
// The remove badge on a thumbnail, and the slop that makes it a full target.
const BADGE_SIZE = theme.iconSizes.sm + 2 * theme.spacing.xs;
const BADGE_HIT_SLOP = (theme.touchTarget - BADGE_SIZE) / 2;

interface ComposerButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled: boolean;
  color: ColorPath;
}

function ComposerButton({ icon, label, onPress, disabled, color }: ComposerButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}>
      <Icon name={icon} size="lg" color={color} />
    </Pressable>
  );
}

// The message box at the bottom of a chat: photos waiting to go, the photo
// buttons, the text and Send. It owns the chat's keyboard handling: placed
// last in a full-height column, its padding lifts it onto the keyboard and
// the content above shrinks, moving with the keyboard as it opens. The app is
// edge-to-edge, so the window doesn't resize for the keyboard. The keyboard's
// position is measured from the top of the window, the composer's from the
// top of its screen, which starts below the header: hence the offset.
export function ChatComposer({
  value,
  onChangeText,
  photos,
  onRemovePhoto,
  onPickPhotos,
  onTakePhoto,
  canAddPhotos,
  photoHint,
  onSend,
  canSend,
  sending,
  error,
}: ChatComposerProps) {
  // Must render inside a navigator; the chat screen is inside a Stack.
  const headerHeight = useHeaderHeight();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
      style={styles.container}>
      {error ? (
        <Typography variant="captionS" color="status.error">
          {error}
        </Typography>
      ) : null}

      {photos.length > 0 ? (
        <View style={styles.photos}>
          {photos.map((photo, index) => (
            <View key={photo.key} style={sending && styles.disabled}>
              <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" />
              <Pressable
                onPress={() => onRemovePhoto(photo.key)}
                disabled={sending}
                hitSlop={BADGE_HIT_SLOP}
                accessibilityRole="button"
                accessibilityLabel={`Remove photo ${index + 1}`}
                accessibilityState={{ disabled: sending }}
                style={styles.badge}>
                <Icon name="close" size="sm" color="text.inverse" />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {photoHint ? (
        <Typography variant="captionS" color="textMuted.default">
          {photoHint}
        </Typography>
      ) : null}

      <View style={styles.row}>
        <ComposerButton
          icon="images-outline"
          label="Add photos from gallery"
          onPress={onPickPhotos}
          disabled={!canAddPhotos}
          color="text.primary"
        />
        <ComposerButton
          icon="camera-outline"
          label="Take a photo"
          onPress={onTakePhoto}
          disabled={!canAddPhotos}
          color="text.primary"
        />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="Message"
          placeholderTextColor={resolveColor('textMuted.subtle')}
          multiline
          editable={!sending}
          accessibilityLabel="Message"
          accessibilityState={{ disabled: sending }}
          style={styles.input}
        />
        {sending ? (
          <View style={styles.button}>
            <ActivityIndicator
              color={resolveColor('primary.default')}
              accessibilityLabel="Sending"
            />
          </View>
        ) : (
          <ComposerButton
            icon="send"
            label="Send"
            onPress={onSend}
            disabled={!canSend}
            color="primary.default"
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderTopWidth: theme.borderWidth,
    borderTopColor: theme.colors.border.default,
    backgroundColor: theme.colors.surface.default,
  },
  photos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  photo: {
    width: theme.photoThumbnail,
    height: theme.photoThumbnail,
    borderRadius: theme.radii.sm,
  },
  // Overlaps the thumbnail's corner.
  badge: {
    position: 'absolute',
    top: theme.spacing.xs,
    right: theme.spacing.xs,
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.surface.inverse,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.spacing.xs,
  },
  button: {
    width: theme.touchTarget,
    height: theme.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: theme.touchTarget,
    maxHeight: MAX_ROWS * theme.lineHeights.bodyM + 2 * theme.spacing.sm,
    borderWidth: theme.borderWidth,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    fontFamily: resolveFontFamily('bodyM'),
    fontSize: theme.fontSizes.bodyM,
    lineHeight: theme.lineHeights.bodyM,
    color: theme.colors.text.primary,
    textAlignVertical: 'center',
  },
  disabled: {
    opacity: theme.opacity.disabled,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
});
