import { router } from 'expo-router';

import { intakeStore } from '@/stores/intake/IntakeStore';

// Into the AI intake, from Home's banner or a trade search with no match. A
// booked session is frozen; the next problem starts a new one.
export function openIntake(): void {
  if (intakeStore.isBooked) intakeStore.startNew();
  router.push('/intake');
}
