import { Image } from 'expo-image';
import { useHeaderHeight } from 'expo-router/react-navigation';
import type { Ref } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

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
  // The text input, for a screen that puts the cursor there ("Add more detail").
  inputRef?: Ref<TextInput>;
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
// the content above shrinks. The app is edge-to-edge, so the window doesn't
// resize for the keyboard; the offset is as in FormScrollView.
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
  inputRef,
}: ChatComposerProps) {
  // Must render inside a navigator; the chat screen is inside a Stack.
  const headerHeight = useHeaderHeight();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
      style={styles.container}>
      {error ? (
        <Typography variant="bodySmall" color="status.error">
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
        <Typography variant="bodySmall" color="textMuted.default">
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
          ref={inputRef}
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
    maxHeight: MAX_ROWS * theme.lineHeights.body + 2 * theme.spacing.sm,
    borderWidth: theme.borderWidth,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    fontFamily: resolveFontFamily('body'),
    fontSize: theme.fontSizes.body,
    lineHeight: theme.lineHeights.body,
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
