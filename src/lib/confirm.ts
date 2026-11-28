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

export interface Choice {
  label: string;
  onPress: () => void;
}

export interface ChoiceOptions {
  title: string;
  message: string;
  keepLabel: string;
  // Android's dialog holds three buttons: the keep choice and these.
  choices: [Choice] | [Choice, Choice];
}

// A question with one or two ways on; the keep choice, back or a tap
// outside does nothing. Android lays them out keep, then the choices in order.
export function chooseAction({ title, message, keepLabel, choices }: ChoiceOptions): void {
  Alert.alert(
    title,
    message,
    [
      { text: keepLabel, style: 'cancel' },
      ...choices.map(({ label, onPress }) => ({ text: label, onPress })),
    ],
    { cancelable: true },
  );
}

// Says something with nothing to choose.
export function notify(title: string, message: string): void {
  Alert.alert(title, message, [{ text: 'OK' }], { cancelable: true });
}
