import { confirmDestructive } from '@/lib/confirm';
import { authStore } from '@/stores/auth/AuthStore';

// Log out after a confirm, from either side's account screen. Staying is the
// safe choice; dismissing the dialog stays.
export function confirmLogout(): void {
  confirmDestructive({
    title: 'Log out?',
    message: "You'll need to sign in again to see your jobs.",
    confirmLabel: 'Log out',
    keepLabel: 'Stay',
    onConfirm: () => void authStore.logout(),
  });
}
