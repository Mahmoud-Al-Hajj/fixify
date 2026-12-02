import { Image } from 'expo-image';
import { useHeaderHeight } from 'expo-router/react-navigation';
import type { Ref } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { Icon, type IconName } from './Icon';
import { Link } from './Link';
import { Typography } from './Typography';
import { VoiceNote, type VoiceNoteView } from './VoiceNote';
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
  // Opens the choice of camera or gallery.
  onAddPhotos: () => void;
  canAddPhotos: boolean;
  // Why the photo button is off, shown just above it.
  photoHint?: string;
  onStartRecording: () => void;
  canRecord: boolean;
  // Why the mic is off, shown with the photo hint.
  voiceHint?: string;
  // While a voice note records: "0:12 / 1:00", and how far toward the limit, 0–1.
  recording: { label: string; progress: number } | null;
  onStopRecording: () => void;
  onCancelRecording: () => void;
  // The recorded clip waiting to be sent, playable before it goes.
  draftVoiceNote: VoiceNoteView | null;
  onRemoveVoiceNote: () => void;
  onSend: () => void;
  canSend: boolean;
  // While a message is sending, the input and photos are locked.
  sending: boolean;
  // Shown above the input.
  error?: string;
  // An "Open settings" link under the error, for a permission refused for good.
  onOpenSettings?: () => void;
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
// button, the text and Send. It owns the chat's keyboard handling: placed
// last in a full-height column, its padding lifts it onto the keyboard and
// the content above shrinks. The app is edge-to-edge, so the window doesn't
// resize for the keyboard; the offset is as in FormScrollView.
export function ChatComposer({
  value,
  onChangeText,
  photos,
  onRemovePhoto,
  onAddPhotos,
  canAddPhotos,
  photoHint,
  onStartRecording,
  canRecord,
  voiceHint,
  recording,
  onStopRecording,
  onCancelRecording,
  draftVoiceNote,
  onRemoveVoiceNote,
  onSend,
  canSend,
  sending,
  error,
  onOpenSettings,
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
      {error && onOpenSettings ? (
        <View style={styles.settings}>
          <Link label="Open settings" onPress={onOpenSettings} />
        </View>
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

      {voiceHint ? (
        <Typography variant="bodySmall" color="textMuted.default">
          {voiceHint}
        </Typography>
      ) : null}

      {draftVoiceNote !== null ? (
        <View style={[styles.clip, sending && styles.disabled]}>
          <View style={styles.clipNote}>
            <VoiceNote {...draftVoiceNote} side="start" />
          </View>
          <ComposerButton
            icon="close"
            label="Remove voice note"
            onPress={onRemoveVoiceNote}
            disabled={sending}
            color="text.primary"
          />
        </View>
      ) : null}

      {recording !== null ? (
        // Cancel and Stop at opposite ends, so a slip doesn't discard a clip.
        <View style={[styles.row, styles.recordingRow]}>
          <ComposerButton
            icon="close"
            label="Discard recording"
            onPress={onCancelRecording}
            disabled={false}
            color="text.primary"
          />
          <View style={styles.recordingBody}>
            <View style={styles.dot} />
            <Typography variant="body" color="text.primary">
              {recording.label}
            </Typography>
            <View style={styles.track} importantForAccessibility="no-hide-descendants">
              <View style={[styles.fill, { width: `${recording.progress * 100}%` }]} />
            </View>
          </View>
          <ComposerButton
            icon="stop"
            label="Stop recording"
            onPress={onStopRecording}
            disabled={false}
            color="status.error"
          />
        </View>
      ) : (
        <View style={styles.row}>
          <ComposerButton
            icon="images-outline"
            label="Add photos"
            onPress={onAddPhotos}
            disabled={!canAddPhotos}
            color="text.primary"
          />
          <ComposerButton
            icon="mic-outline"
            label="Record a voice note"
            onPress={() => {
              // The input row gives way to the recording row.
              Keyboard.dismiss();
              onStartRecording();
            }}
            disabled={!canRecord}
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
      )}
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
  // The link sits at its text's width, not stretched across the composer.
  settings: {
    alignSelf: 'flex-start',
  },
  // The draft clip, in the other side's bubble colors.
  clip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingLeft: theme.spacing.sm,
    borderRadius: theme.radii.lg,
    backgroundColor: theme.colors.surface.subtle,
  },
  clipNote: {
    flex: 1,
  },
  recordingRow: {
    alignItems: 'center',
  },
  recordingBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  dot: {
    width: theme.spacing.sm,
    height: theme.spacing.sm,
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.status.error,
  },
  track: {
    flex: 1,
    height: theme.progressHeight,
    borderRadius: theme.radii.full,
    overflow: 'hidden',
    backgroundColor: theme.colors.border.default,
  },
  fill: {
    height: theme.progressHeight,
    backgroundColor: theme.colors.primary.default,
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
