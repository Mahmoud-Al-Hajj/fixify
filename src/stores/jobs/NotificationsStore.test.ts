import { beforeEach, expect, jest, test } from '@jest/globals';

import {
  getNotifications,
  markNotificationRead,
  markNotificationsRead,
  type Notification,
  type NotificationsResponse,
} from '@/api/notifications';
import { ApiError } from '@/lib/apiClient';
import { dayHeading, formatTime } from '@/lib/dateTime';
import { authStore } from '@/stores/auth/AuthStore';

import { NotificationsStore, notificationsStore } from './NotificationsStore';

jest.mock('@/api/notifications', () => ({
  getNotifications: jest.fn(),
  markNotificationsRead: jest.fn(),
  markNotificationRead: jest.fn(),
}));
jest.mock('@/stores/auth/AuthStore', () => ({
  authStore: { onSignOut: jest.fn(), isProvider: false },
}));

const feedMock = jest.mocked(getNotifications);
const markMock = jest.mocked(markNotificationsRead);
const oneMock = jest.mocked(markNotificationRead);

// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const NEWEST = '2026-11-07T10:15:00.000';

function item(id: string, overrides: Partial<Notification> = {}): Notification {
  return {
    id,
    type: 'quote_proposed',
    at: NEWEST,
    actor: 'provider',
    details: null,
    requestId: 'r-1',
    categoryName: 'Electrical',
    otherPartyName: 'Rami Haddad',
    unread: true,
    ...overrides,
  };
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  jest.resetAllMocks();
  feedMock.mockResolvedValue({
    unreadCount: 3,
    notifications: [item('n2'), item('n1', { at: '2026-11-06T09:00:00.000', unread: false })],
  });
  markMock.mockResolvedValue({ unreadCount: 0 });
});

test('load keeps the feed newest first, as the server sent it, and the unread count', async () => {
  const store = new NotificationsStore();

  await store.load();

  expect(store.items.map((n) => n.id)).toEqual(['n2', 'n1']);
  expect(store.unreadCount).toBe(3);
  expect(store.hasUnread).toBe(true);
  expect(store.hasLoaded).toBe(true);
  expect(store.isEmpty).toBe(false);
  expect(markMock).not.toHaveBeenCalled();
});

test('rows read their mark, what happened, then who and at what time', async () => {
  const store = new NotificationsStore();

  await store.load();

  expect(store.rows[0]).toEqual({
    key: 'n2',
    requestId: 'r-1',
    icon: 'pricetag-outline',
    tone: 'primary',
    text: 'Quote sent',
    meta: `Rami Haddad · ${formatTime(NEWEST)}`,
    unread: true,
  });
});

test('a row from a deleted account shows only the time', async () => {
  feedMock.mockResolvedValue({ unreadCount: 0, notifications: [item('n1', { actor: null })] });
  const store = new NotificationsStore();

  await store.load();

  expect(store.rows[0].meta).toBe(formatTime(NEWEST));
});

test('an unknown event type still gets a mark', async () => {
  feedMock.mockResolvedValue({ unreadCount: 0, notifications: [item('n1', { type: 'new_type' })] });
  const store = new NotificationsStore();

  await store.load();

  expect(store.rows[0]).toMatchObject({ icon: 'notifications-outline', text: 'Job updated' });
});

test('sections group the rows by day, newest first, headed from the day of the load', async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 7, 12) });
  feedMock.mockResolvedValue({
    unreadCount: 0,
    notifications: [
      item('n4'),
      item('n3', { at: '2026-11-07T08:00:00.000' }),
      item('n2', { at: '2026-11-06T23:30:00.000' }),
      item('n1', { at: '2026-10-30T09:00:00.000' }),
    ],
  });
  const store = new NotificationsStore();

  await store.load();
  jest.useRealTimers();

  expect(
    store.sections.map(({ key, title, data }) => ({ key, title, ids: data.map((r) => r.key) })),
  ).toEqual([
    { key: '2026-11-07', title: 'Today', ids: ['n4', 'n3'] },
    { key: '2026-11-06', title: 'Yesterday', ids: ['n2'] },
    {
      key: '2026-10-30',
      title: dayHeading('2026-10-30T09:00:00.000', new Date(2026, 10, 7)),
      ids: ['n1'],
    },
  ]);
});

test('an empty feed is empty once loaded', async () => {
  feedMock.mockResolvedValue({ unreadCount: 0, notifications: [] });
  const store = new NotificationsStore();

  expect(store.isEmpty).toBe(false);
  await store.load();

  expect(store.isEmpty).toBe(true);
  expect(store.hasUnread).toBe(false);
});

test.each<[string, Partial<Notification>]>([
  ['a malformed time', { at: '2026-11-07 10:15' }],
  ['an unknown actor', { actor: 'admin' as Notification['actor'] }],
])('%s makes the load an error', async (_, overrides) => {
  feedMock.mockResolvedValue({ unreadCount: 1, notifications: [item('n1', overrides)] });
  const store = new NotificationsStore();

  await store.load();

  expect(store.items).toEqual([]);
  expect(store.hasLoaded).toBe(false);
  expect(store.error).not.toBeNull();
});

test("a refused load shows the server's message", async () => {
  feedMock.mockRejectedValue(new ApiError(500, 'INTERNAL', 'Something went wrong'));
  const store = new NotificationsStore();

  await store.load();

  expect(store.error).toBe('Something went wrong');
  expect(store.isLoading).toBe(false);
});

test('only the newest load writes its result', async () => {
  const first = deferred<NotificationsResponse>();
  feedMock.mockReturnValueOnce(first.promise);
  const store = new NotificationsStore();

  const older = store.load();
  await store.load();
  first.resolve({ unreadCount: 9, notifications: [item('old')] });
  await older;

  expect(store.items.map((n) => n.id)).toEqual(['n2', 'n1']);
  expect(store.unreadCount).toBe(3);
});

test("mark all sends the newest shown item's time, unchanged, and clears rows once confirmed", async () => {
  const pending = deferred<{ unreadCount: number }>();
  markMock.mockReturnValue(pending.promise);
  const store = new NotificationsStore();
  await store.load();

  const marking = store.markAllRead();
  expect(store.isMarkingAll).toBe(true);
  expect(store.rows[0].unread).toBe(true);
  pending.resolve({ unreadCount: 0 });
  await marking;

  expect(markMock).toHaveBeenCalledWith({ readUpTo: NEWEST });
  expect(store.rows.every((row) => !row.unread)).toBe(true);
  expect(store.unreadCount).toBe(0);
  expect(store.isMarkingAll).toBe(false);
});

test('mark all sends nothing when nothing is unread', async () => {
  feedMock.mockResolvedValue({ unreadCount: 0, notifications: [item('n1', { unread: false })] });
  const store = new NotificationsStore();
  await store.load();

  await store.markAllRead();

  expect(markMock).not.toHaveBeenCalled();
});

test('a failed mark all goes to markError and leaves the rows unread', async () => {
  markMock.mockRejectedValue(new ApiError(500, 'INTERNAL', 'Could not save'));
  const store = new NotificationsStore();
  await store.load();

  await store.markAllRead();

  expect(store.markError).toBe('Could not save');
  expect(store.error).toBeNull();
  expect(store.unreadCount).toBe(3);
  expect(store.rows[0].unread).toBe(true);
  expect(store.isMarkingAll).toBe(false);
});

test('a tapped row marks only itself, once confirmed', async () => {
  feedMock.mockResolvedValue({ unreadCount: 2, notifications: [item('n2'), item('n1')] });
  oneMock.mockResolvedValue({ unreadCount: 1 });
  const store = new NotificationsStore();
  await store.load();

  await store.markOneRead('n1');

  expect(oneMock).toHaveBeenCalledWith('n1');
  expect(store.rows.map((row) => row.unread)).toEqual([true, false]);
  expect(store.unreadCount).toBe(1);
});

test('a tapped row that is already read sends nothing', async () => {
  const store = new NotificationsStore();
  await store.load();

  await store.markOneRead('n1');

  expect(oneMock).not.toHaveBeenCalled();
});

test('a failed row mark goes to markError and leaves the row unread', async () => {
  oneMock.mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'Notification not found'));
  const store = new NotificationsStore();
  await store.load();

  await store.markOneRead('n2');

  expect(store.markError).toBe('Notification not found');
  expect(store.rows[0].unread).toBe(true);
  expect(store.unreadCount).toBe(3);
});

test('a load since the tap wins over a late row mark', async () => {
  const pending = deferred<{ unreadCount: number }>();
  oneMock.mockReturnValue(pending.promise);
  const store = new NotificationsStore();
  await store.load();

  const marking = store.markOneRead('n2');
  feedMock.mockResolvedValue({ unreadCount: 5, notifications: [item('n2')] });
  await store.load();
  pending.resolve({ unreadCount: 0 });
  await marking;

  expect(store.unreadCount).toBe(5);
  expect(store.rows[0].unread).toBe(true);
});

test('sign-out drops a load in flight and clears the feed', async () => {
  const pending = deferred<NotificationsResponse>();
  feedMock.mockReturnValue(pending.promise);

  const loading = notificationsStore.load();
  signOut();
  pending.resolve({ unreadCount: 2, notifications: [item('n1')] });
  await loading;

  expect(notificationsStore.items).toEqual([]);
  expect(notificationsStore.unreadCount).toBe(0);
  expect(notificationsStore.hasLoaded).toBe(false);
  expect(notificationsStore.isLoading).toBe(false);
});
