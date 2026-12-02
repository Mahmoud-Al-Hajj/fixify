import { AccessibilityInfo } from 'react-native';

// Reads a result out to a screen reader when the screen shows it without
// moving focus (WCAG 4.1.3 status messages): milestones only, never a ticking
// timer. Does nothing when no screen reader is running.
export function announce(message: string): void {
  AccessibilityInfo.announceForAccessibility(message);
}
