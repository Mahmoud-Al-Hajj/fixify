import { beforeEach, expect, jest, test } from '@jest/globals';

import { listProviderSlots, type ProviderSlotsResponse, type Slot } from '@/api/providers';
import { addFollowUpVisit, type AddFollowUpVisitResponse } from '@/api/requests';
import { ApiError } from '@/lib/apiClient';
import { authStore } from '@/stores/auth/AuthStore';

import {
  FOLLOW_UP_CONFLICT_MESSAGE,
  FOLLOW_UP_NOT_ADDED_MESSAGE,
  FollowUpFormStore,
  followUpFormStore,
} from './FollowUpFormStore';

jest.mock('@/api/providers', () => ({ getProvider: jest.fn(), listProviderSlots: jest.fn() }));
jest.mock('@/api/requests', () => ({ addFollowUpVisit: jest.fn() }));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));

const listSlotsMock = jest.mocked(listProviderSlots);
const addVisitMock = jest.mocked(addFollowUpVisit);

// Captured before beforeEach resets the mocks; this store registers last.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const morning: Slot = {
  start: '2026-11-10T09:00:00.000',
  end: '2026-11-10T10:00:00.000',
  conflictRequestId: null,
};
const afternoon: Slot = {
  start: '2026-11-10T14:00:00.000',
  end: '2026-11-10T15:00:00.000',
  conflictRequestId: null,
};
const nextDay: Slot = {
  start: '2026-11-11T09:00:00.000',
  end: '2026-11-11T10:00:00.000',
  conflictRequestId: null,
};

// The store only checks that the call succeeded.
const booked = { request: {} } as AddFollowUpVisitResponse;

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

async function openedWithChoice(): Promise<FollowUpFormStore> {
  const store = new FollowUpFormStore();
  await store.open('r-1', 'p-1');
  store.selectSlot(morning.start);
  return store;
}

beforeEach(() => {
  jest.resetAllMocks();
  listSlotsMock.mockResolvedValue({ slots: [morning, afternoon, nextDay] });
});

test('open loads the 60-minute times, grouped by day', async () => {
  const store = new FollowUpFormStore();

  await store.open('r-1', 'p-1');

  expect(listSlotsMock).toHaveBeenCalledWith('p-1', 60);
  expect(store.slotsByDay).toEqual([
    { date: '2026-11-10', slots: [morning, afternoon] },
    { date: '2026-11-11', slots: [nextDay] },
  ]);
  expect(store.slotsLoading).toBe(false);
});

test('a provider who paused new jobs gets the paused state, not an error', async () => {
  listSlotsMock.mockRejectedValue(new ApiError(409, 'CONFLICT', 'Not accepting'));
  const store = new FollowUpFormStore();

  await store.open('r-1', 'p-1');

  expect(store.notAccepting).toBe(true);
  expect(store.loadError).toBeNull();
});

test('a failed load is an error, and no time stays chosen', async () => {
  const store = await openedWithChoice();
  listSlotsMock.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));

  await store.loadSlots();

  expect(store.loadError).toBe('Could not reach');
  expect(store.selectedSlot).toBeNull();
});

test.each<[string, ApiError, boolean]>([
  ['paused', new ApiError(409, 'CONFLICT', 'Not accepting'), true],
  ['failed', new ApiError(0, 'NETWORK_ERROR', 'Could not reach'), false],
])('a reload that %s offers no times, though the old list stays', async (_name, error, paused) => {
  const store = await openedWithChoice();
  expect(store.hasTimes).toBe(true);
  listSlotsMock.mockRejectedValue(error);

  await store.loadSlots();

  expect(store.notAccepting).toBe(paused);
  expect(store.slots).not.toEqual([]);
  expect(store.hasTimes).toBe(false);
});

test('a malformed time is an error, never rendered', async () => {
  listSlotsMock.mockResolvedValue({ slots: [{ ...morning, start: '2026-11-10T09:00Z' }] });
  const store = new FollowUpFormStore();

  await store.open('r-1', 'p-1');

  expect(store.slots).toEqual([]);
  expect(store.loadError).not.toBeNull();
});

test('a new length reloads and drops the chosen time', async () => {
  const store = await openedWithChoice();

  await store.setDuration(120);

  expect(listSlotsMock).toHaveBeenLastCalledWith('p-1', 120);
  expect(store.selectedStart).toBeNull();
});

test('the first day is shown until another is chosen', async () => {
  const store = new FollowUpFormStore();
  await store.open('r-1', 'p-1');
  expect(store.shownDay?.date).toBe('2026-11-10');

  store.selectDay('2026-11-11');

  expect(store.shownDay).toEqual({ date: '2026-11-11', slots: [nextDay] });
});

test('another day drops a time chosen on the one before; the same day keeps it', async () => {
  const store = await openedWithChoice();

  store.selectDay('2026-11-10');
  expect(store.selectedStart).toBe(morning.start);

  store.selectDay('2026-11-11');
  expect(store.selectedStart).toBeNull();
});

test('a day that loses its times falls back to the first day', async () => {
  const store = new FollowUpFormStore();
  await store.open('r-1', 'p-1');
  store.selectSlot(nextDay.start);
  listSlotsMock.mockResolvedValue({ slots: [morning] });

  await store.loadSlots();

  expect(store.selectedStart).toBeNull();
  expect(store.shownDay?.date).toBe('2026-11-10');
});

test('a new length shows the first day again', async () => {
  const store = new FollowUpFormStore();
  await store.open('r-1', 'p-1');
  store.selectDay('2026-11-11');

  await store.setDuration(120);

  expect(store.selectedDate).toBeNull();
  expect(store.shownDay?.date).toBe('2026-11-10');
});

test('only an offered time can be chosen', async () => {
  const store = new FollowUpFormStore();
  await store.open('r-1', 'p-1');

  store.selectSlot('2026-11-20T09:00:00.000');

  expect(store.selectedSlot).toBeNull();
});

test('an older load never overwrites a newer one', async () => {
  const store = new FollowUpFormStore();
  const first = deferred<ProviderSlotsResponse>();
  listSlotsMock.mockReturnValueOnce(first.promise);
  const older = store.open('r-1', 'p-1');
  listSlotsMock.mockResolvedValueOnce({ slots: [afternoon] });

  await store.setDuration(120);
  first.resolve({ slots: [morning] });
  await older;

  expect(store.slots).toEqual([afternoon]);
  expect(store.slotsLoading).toBe(false);
});

test('without a chosen time nothing is sent', async () => {
  const store = new FollowUpFormStore();
  await store.open('r-1', 'p-1');

  expect(await store.submit()).toBe(false);
  expect(addVisitMock).not.toHaveBeenCalled();
});

test('submit sends the slot start untouched, with the length', async () => {
  const store = await openedWithChoice();
  addVisitMock.mockResolvedValue(booked);

  expect(await store.submit()).toBe(true);

  expect(addVisitMock).toHaveBeenCalledWith('r-1', {
    start: '2026-11-10T09:00:00.000',
    durationMinutes: 60,
  });
});

// docs/decisions.md, "A form that leaves on success stays submitting": the
// screen leaves as it is, and the next open drops the booked time.
test('a booked time stays chosen and submitting until the next open', async () => {
  const store = await openedWithChoice();
  addVisitMock.mockResolvedValue(booked);

  await store.submit();

  expect(store.selectedStart).toBe('2026-11-10T09:00:00.000');
  expect(store.isSubmitting).toBe(true);

  await store.open('r-1', 'p-1');

  expect(store.selectedStart).toBeNull();
  expect(store.isSubmitting).toBe(false);
});

test('a conflict says so and shows what is still offered, without retrying', async () => {
  const store = await openedWithChoice();
  addVisitMock.mockRejectedValue(new ApiError(409, 'CONFLICT', 'Overlaps'));
  listSlotsMock.mockResolvedValueOnce({ slots: [afternoon] });

  expect(await store.submit()).toBe(false);

  expect(store.submitError).toBe(FOLLOW_UP_CONFLICT_MESSAGE);
  expect(store.slots).toEqual([afternoon]);
  expect(store.selectedStart).toBeNull();
  expect(addVisitMock).toHaveBeenCalledTimes(1);
  expect(store.isSubmitting).toBe(false);
});

test('the footer, button and hint follow the times and the choice', async () => {
  const store = new FollowUpFormStore();
  await store.open('r-1', 'p-1');
  expect([store.showsFooter, store.hasSelection, store.showsPickHint]).toEqual([true, false, true]);

  store.selectSlot(morning.start);
  expect([store.showsFooter, store.hasSelection, store.showsPickHint]).toEqual([true, true, false]);

  listSlotsMock.mockResolvedValue({ slots: [] });
  await store.loadSlots();
  expect([store.showsFooter, store.hasSelection, store.showsPickHint]).toEqual([
    false,
    false,
    false,
  ]);
});

test('a conflict with no times left keeps the footer for its error', async () => {
  const store = await openedWithChoice();
  addVisitMock.mockRejectedValue(new ApiError(409, 'CONFLICT', 'Overlaps'));
  listSlotsMock.mockResolvedValueOnce({ slots: [] });

  await store.submit();

  expect(store.hasTimes).toBe(false);
  expect([store.showsFooter, store.showsPickHint]).toEqual([true, false]);
});

test('a job that moved on says the visit was not added', async () => {
  const store = await openedWithChoice();
  addVisitMock.mockRejectedValue(new ApiError(409, 'INVALID_TRANSITION', 'Not in progress'));

  expect(await store.submit()).toBe(false);

  expect(store.submitError).toBe(FOLLOW_UP_NOT_ADDED_MESSAGE);
  expect(listSlotsMock).toHaveBeenCalledTimes(1);
});

test('a second tap while sending sends nothing', async () => {
  const store = await openedWithChoice();
  addVisitMock.mockReturnValue(deferred<AddFollowUpVisitResponse>().promise);

  void store.submit();

  expect(await store.submit()).toBe(false);
  expect(addVisitMock).toHaveBeenCalledTimes(1);
});

test('another job starts from nothing', async () => {
  const store = await openedWithChoice();
  await store.setDuration(120);

  await store.open('r-2', 'p-1');

  expect(store.durationMinutes).toBe(60);
  expect(store.selectedStart).toBeNull();
});

test('sign-out during a load drops it', async () => {
  const late = deferred<ProviderSlotsResponse>();
  listSlotsMock.mockReturnValueOnce(late.promise);
  const loading = followUpFormStore.open('r-1', 'p-1');

  signOut();
  late.resolve({ slots: [morning] });
  await loading;

  expect(followUpFormStore.jobId).toBeNull();
  expect(followUpFormStore.slots).toEqual([]);
  expect(followUpFormStore.slotsLoading).toBe(false);
});
