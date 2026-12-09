import { makeAutoObservable, runInAction } from 'mobx';

import {
  getNotifications,
  markNotificationRead,
  markNotificationsRead,
  type Notification,
} from '@/api/notifications';
import { PullState } from '@/helpers/PullState';
import { toUserMessage } from '@/lib/apiClient';
import { dayHeading, formatTime } from '@/lib/dateTime';
import { REQUEST_ACTOR_ROLE } from '@/lib/enums';
import { eventLine, eventMark, isWellFormedEntry, type EventMark } from '@/lib/jobEvents';
import { authStore } from '@/stores/auth/AuthStore';

// One feed row: its mark, what happened, then who and at what time ("Rami ·
// 9:00"); the day is its section's heading.
export interface NotificationRow extends EventMark {
  key: string;
  requestId: string;
  text: string;
  meta: string;
  unread: boolean;
}

// One day of the feed, keyed by its wall-clock date ("2026-11-14").
export interface NotificationSection {
  key: string;
  title: string;
  data: NotificationRow[];
}

// The signed-in user's notification feed, for either role: the newest 50
// actions the other party took on their jobs. Loaded on every visit to the
// feed and to the home screen that shows the unread dot. Opening the feed
// marks nothing: a tapped row marks itself, "Mark all as read" marks up to the
// newest item shown. User-scoped, so it is cleared on sign-out.
export class NotificationsStore {
  items: Notification[] = [];
  unreadCount = 0;
  hasLoaded = false;
  isLoading = false;
  readonly pull = new PullState();
  error: string | null = null;
  markError: string | null = null;
  isMarkingAll = false;
  // The phone's date when the feed arrived: what "Today" means in its headings.
  loadedOn = new Date();
  // Only the newest load may write its result.
  private loadSeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq'>(this, { loadSeq: false });
  }

  get isEmpty(): boolean {
    return this.hasLoaded && this.items.length === 0;
  }

  get hasUnread(): boolean {
    return this.unreadCount > 0;
  }

  // The feed excludes the viewer's own actions, so `who` is the other party's
  // name, or none once their account is gone.
  get rows(): NotificationRow[] {
    const role = authStore.isProvider ? REQUEST_ACTOR_ROLE.PROVIDER : REQUEST_ACTOR_ROLE.CUSTOMER;
    return this.items.map((item) => {
      const { text, who } = eventLine(item, role, item.otherPartyName);
      const when = formatTime(item.at);
      return {
        key: item.id,
        requestId: item.requestId,
        ...eventMark(item.type),
        text,
        meta: who === null ? when : `${who} · ${when}`,
        unread: item.unread,
      };
    });
  }

  // The rows by day, newest first; the server sends them newest first, so one
  // day's rows are always together.
  get sections(): NotificationSection[] {
    const rows = this.rows;
    const sections: NotificationSection[] = [];
    this.items.forEach((item, index) => {
      const key = item.at.slice(0, 10);
      const last = sections.at(-1);
      if (last?.key === key) {
        last.data.push(rows[index]);
      } else {
        sections.push({ key, title: dayHeading(item.at, this.loadedOn), data: [rows[index]] });
      }
    });
    return sections;
  }

  async load(): Promise<void> {
    const seq = ++this.loadSeq;
    this.isLoading = true;
    this.error = null;
    try {
      const { unreadCount, notifications } = await getNotifications();
      if (seq !== this.loadSeq) return;
      if (!notifications.every(isWellFormedEntry)) {
        throw new Error('GET /notifications returned a malformed time or actor');
      }
      runInAction(() => {
        this.items = notifications;
        this.unreadCount = unreadCount;
        this.loadedOn = new Date();
        this.hasLoaded = true;
      });
    } catch (err) {
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        this.error = toUserMessage(err);
      });
    } finally {
      if (seq === this.loadSeq) {
        runInAction(() => {
          this.isLoading = false;
        });
      }
    }
  }

  // "Mark all as read": sends the newest shown `at` unchanged; rows lose their
  // unread look only once the server confirms.
  async markAllRead(): Promise<void> {
    const newest = this.items[0];
    if (newest === undefined || this.unreadCount === 0 || this.isMarkingAll) return;
    // A load or sign-out since then has the fresher count.
    const seq = this.loadSeq;
    this.isMarkingAll = true;
    this.markError = null;
    try {
      const { unreadCount } = await markNotificationsRead({ readUpTo: newest.at });
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        this.items = this.items.map((item) => ({ ...item, unread: false }));
        this.unreadCount = unreadCount;
      });
    } catch (err) {
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        this.markError = toUserMessage(err);
      });
    } finally {
      // Cleared even after a newer load, which never starts a second mark.
      runInAction(() => {
        this.isMarkingAll = false;
      });
    }
  }

  // A tapped row marks only itself, once the server confirms.
  async markOneRead(id: string): Promise<void> {
    if (this.items.find((item) => item.id === id)?.unread !== true) return;
    const seq = this.loadSeq;
    this.markError = null;
    try {
      const { unreadCount } = await markNotificationRead(id);
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        this.items = this.items.map((item) => (item.id === id ? { ...item, unread: false } : item));
        this.unreadCount = unreadCount;
      });
    } catch (err) {
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        this.markError = toUserMessage(err);
      });
    }
  }

  reset(): void {
    this.loadSeq++;
    this.items = [];
    this.unreadCount = 0;
    this.hasLoaded = false;
    this.isLoading = false;
    this.error = null;
    this.markError = null;
    this.isMarkingAll = false;
  }
}

export const notificationsStore = new NotificationsStore();
authStore.onSignOut(() => notificationsStore.reset());
