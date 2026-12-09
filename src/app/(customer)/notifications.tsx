import { router } from 'expo-router';

import { NotificationsScreen } from '@/screens/shared/notifications/NotificationsScreen';

function openJob(id: string): void {
  router.push({ pathname: '/jobs/[id]', params: { id } });
}

// "/notifications": what providers did on the customer's jobs.
export default function CustomerNotifications() {
  return <NotificationsScreen onOpenJob={openJob} />;
}
