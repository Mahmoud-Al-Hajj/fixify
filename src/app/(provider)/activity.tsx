import { router } from 'expo-router';

import { NotificationsScreen } from '@/screens/shared/notifications/NotificationsScreen';

function openJob(id: string): void {
  router.push({ pathname: '/requests/[id]', params: { id } });
}

// "/activity": what customers did on the provider's jobs.
export default function ProviderActivity() {
  return <NotificationsScreen onOpenJob={openJob} />;
}
