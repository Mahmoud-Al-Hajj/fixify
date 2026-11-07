import { Alert } from 'react-native';

export interface ConfirmOptions {
  title: string;
  message: string;
  // The choice that acts, e.g. "Cancel job".
  confirmLabel: string;
  // The safe choice, e.g. "Keep job".
  keepLabel: string;
  onConfirm: () => void;
}

// The one place the app asks before an action: Android's own dialog.
// Dismissing it, by back or a tap outside, is the safe choice.
function ask(
  { title, message, confirmLabel, keepLabel, onConfirm }: ConfirmOptions,
  style: 'default' | 'destructive',
): void {
  Alert.alert(
    title,
    message,
    [
      { text: keepLabel, style: 'cancel' },
      { text: confirmLabel, style, onPress: onConfirm },
    ],
    { cancelable: true },
  );
}

// Before something is lost, e.g. cancelling a job.
export function confirmDestructive(options: ConfirmOptions): void {
  ask(options, 'destructive');
}

// Before a step that can't be undone but loses nothing, e.g. completing a job.
export function confirmAction(options: ConfirmOptions): void {
  ask(options, 'default');
}

export interface PhotoSourceOptions {
  title: string;
  onCamera: () => void;
  onLibrary: () => void;
}

// Where new photos come from: the camera or the library. Dismissing the
// dialog adds nothing.
export function choosePhotoSource({ title, onCamera, onLibrary }: PhotoSourceOptions): void {
  Alert.alert(
    title,
    undefined,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Take a photo', onPress: onCamera },
      { text: 'Choose from library', onPress: onLibrary },
    ],
    { cancelable: true },
  );
}
