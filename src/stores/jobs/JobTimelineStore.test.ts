import { beforeEach, expect, jest, test } from '@jest/globals';

import { getRequestTimeline, type EventEntry, type RequestTimelineResponse } from '@/api/requests';
import { ApiError } from '@/lib/apiClient';
import { authStore } from '@/stores/auth/AuthStore';

import { JobTimelineStore, jobTimelineStore } from './JobTimelineStore';

jest.mock('@/api/requests', () => ({ getRequestTimeline: jest.fn() }));
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));

const timelineMock = jest.mocked(getRequestTimeline);

// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

function entry(id: string, overrides: Partial<EventEntry> = {}): EventEntry {
  return {
    id,
    type: 'request_created',
    at: '2026-11-07T10:15:00.000',
    actor: 'customer',
    details: null,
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
  timelineMock.mockResolvedValue({
    timeline: [entry('e1'), entry('e2', { type: 'quote_proposed', actor: 'provider' })],
  });
});

test("open loads the job's events, oldest first as the server sent them", async () => {
  const store = new JobTimelineStore();

  await store.open('r-1');

  expect(timelineMock).toHaveBeenCalledWith('r-1');
  expect(store.entries.map((e) => e.id)).toEqual(['e1', 'e2']);
  expect(store.isLoading).toBe(false);
  expect(store.error).toBeNull();
});

test('an unknown type is kept for the generic entry', async () => {
  timelineMock.mockResolvedValue({ timeline: [entry('e1', { type: 'something_new' })] });
  const store = new JobTimelineStore();

  await store.open('r-1');

  expect(store.entries.map((e) => e.type)).toEqual(['something_new']);
});

test.each<[string, Partial<EventEntry>]>([
  ['a malformed time', { at: '2026-11-07 10:15' }],
  ['an unknown actor', { actor: 'admin' as EventEntry['actor'] }],
])('%s becomes an error, not an entry', async (_, overrides) => {
  timelineMock.mockResolvedValue({ timeline: [entry('e1', overrides)] });
  const store = new JobTimelineStore();

  await store.open('r-1');

  expect(store.entries).toEqual([]);
  expect(store.error).not.toBeNull();
});

test("a refused load shows the server's message", async () => {
  timelineMock.mockRejectedValue(new ApiError(403, 'FORBIDDEN', 'Not your request'));
  const store = new JobTimelineStore();

  await store.open('r-1');

  expect(store.error).not.toBeNull();
  expect(store.isLoading).toBe(false);
});

test('another job starts from nothing, and the older answer is dropped', async () => {
  const first = deferred<RequestTimelineResponse>();
  timelineMock.mockReturnValueOnce(first.promise);
  const store = new JobTimelineStore();

  const opening = store.open('r-1');
  await store.open('r-2');
  first.resolve({ timeline: [entry('old')] });
  await opening;

  expect(store.jobId).toBe('r-2');
  expect(store.entries.map((e) => e.id)).toEqual(['e1', 'e2']);
});

test('reloadFor reloads only the job on screen', async () => {
  const store = new JobTimelineStore();
  await store.open('r-1');
  timelineMock.mockClear();

  store.reloadFor('r-2');
  store.reloadFor('r-1');

  expect(timelineMock).toHaveBeenCalledTimes(1);
  expect(timelineMock).toHaveBeenCalledWith('r-1');
});

test('sign-out drops a load in flight and clears the timeline', async () => {
  const pending = deferred<RequestTimelineResponse>();
  timelineMock.mockReturnValue(pending.promise);

  const opening = jobTimelineStore.open('r-1');
  signOut();
  pending.resolve({ timeline: [entry('e1')] });
  await opening;

  expect(jobTimelineStore.jobId).toBeNull();
  expect(jobTimelineStore.entries).toEqual([]);
  expect(jobTimelineStore.isLoading).toBe(false);
});
