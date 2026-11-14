import type { EventEntry } from '@/api/requests';
import { apiRequest } from '@/lib/apiClient';

// One item of the feed: the other party's action on one of the viewer's jobs,
// in the timeline's event shape (fixify-server src/libraries/notifications.ts:9-14,
// built at :26-38). The viewer's own actions are left out, so `actor` is the
// other party's role, or null once their account is gone.
export interface Notification extends EventEntry {
  requestId: string;
  categoryName: string;
  otherPartyName: string;
  unread: boolean;
}

// src/controllers/notifications.ts:6-12. The newest 50, newest first, no
// paging (src/libraries/notifications.ts:7); unreadCount counts every unread
// event, not only those returned.
export interface NotificationsResponse {
  unreadCount: number;
  notifications: Notification[];
}

// GET /notifications — authenticated, either role.
export function getNotifications(): Promise<NotificationsResponse> {
  return apiRequest<NotificationsResponse>('/notifications');
}

// POST /notifications/read: src/routes/notifications.schema.ts:6-8, strict.
// readUpTo is the `at` of the newest notification shown, sent back unchanged.
export interface MarkNotificationsReadBody {
  readUpTo: string;
}

// src/controllers/notifications.ts:14-22.
export interface MarkNotificationsReadResponse {
  unreadCount: number;
}

// The server only moves the read mark forward and caps it at its own clock.
export function markNotificationsRead(
  body: MarkNotificationsReadBody,
): Promise<MarkNotificationsReadResponse> {
  return apiRequest<MarkNotificationsReadResponse>('/notifications/read', {
    method: 'POST',
    body,
  });
}

// POST /notifications/:id/read: src/routes/notifications.ts:24-28, controller
// :28-38. Marks only that one; marking twice is a no-op, and an id outside
// the caller's feed is a 404.
export function markNotificationRead(id: string): Promise<MarkNotificationsReadResponse> {
  return apiRequest<MarkNotificationsReadResponse>(`/notifications/${id}/read`, {
    method: 'POST',
  });
}
