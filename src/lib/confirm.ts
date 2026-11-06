import { Alert } from 'react-native';

export interface ConfirmOptions {
  title: string;
  message: string;
  // The destructive choice, e.g. "Cancel job".
  confirmLabel: string;
  // The safe choice, e.g. "Keep job".
  keepLabel: string;
  onConfirm: () => void;
}

// The one place the app asks before a destructive action: Android's own
// dialog. Dismissing it, by back or a tap outside, is the safe choice.
export function confirmDestructive({
  title,
  message,
  confirmLabel,
  keepLabel,
  onConfirm,
}: ConfirmOptions): void {
  Alert.alert(
    title,
    message,
    [
      { text: keepLabel, style: 'cancel' },
      { text: confirmLabel, style: 'destructive', onPress: onConfirm },
    ],
    { cancelable: true },
  );
}
