import { beforeEach, expect, jest, test } from '@jest/globals';

import { listProviderSlots, type ProviderSlotsResponse, type Slot } from '@/api/providers';
import { proposeVisitTime, type VisitTimeResponse } from '@/api/requests';
import { ApiError } from '@/lib/apiClient';
import { PROPOSE_WINDOW_CLOSED_MESSAGE } from '@/lib/cancelWindow';
import { authStore } from '@/stores/auth/AuthStore';
import { OWN_BOOKING_MESSAGE } from '@/stores/booking/BookingFormStore';
import { TIME_REFUSED_MESSAGE } from '@/stores/jobs/JobStore';

import {
  RescheduleFormStore,
  rescheduleFormStore,
  TIME_NOT_SENT_MESSAGE,
  type RescheduleTarget,
} from './RescheduleFormStore';

jest.mock('@/api/providers', () => ({ getProvider: jest.fn(), listProviderSlots: jest.fn() }));
jest.mock('@/api/requests', () => ({
  proposeVisitTime: jest.fn(),
  // Plain logic over the error, kept real.
  conflictingRequestId:
    jest.requireActual<typeof import('@/api/requests')>('@/api/requests').conflictingRequestId,
}));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));
jest.mock('@/lib/audio', () => ({ openClip: jest.fn() }));
jest.mock('@/stores/jobs/JobTimelineStore', () => ({ jobTimelineStore: { reloadFor: jest.fn() } }));

const listSlotsMock = jest.mocked(listProviderSlots);
const proposeMock = jest.mocked(proposeVisitTime);

// Captured before beforeEach resets the mocks; this store registers last.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const current: Slot = {
  start: '2026-11-10T09:00:00.000',
  end: '2026-11-10T10:30:00.000',
  conflictRequestId: null,
};
const afternoon: Slot = {
  start: '2026-11-10T14:00:00.000',
  end: '2026-11-10T15:30:00.000',
  conflictRequestId: null,
};
const nextDay: Slot = {
  start: '2026-11-11T09:00:00.000',
  end: '2026-11-11T10:30:00.000',
  conflictRequestId: null,
};

const target: RescheduleTarget = {
  jobId: 'r-1',
  visitId: 'v-1',
  providerId: 'p-1',
  durationMinutes: 90,
  currentStart: current.start,
};

// The store only checks that the call succeeded.
const sent = { request: {} } as VisitTimeResponse;

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

async function openedWithChoice(): Promise<RescheduleFormStore> {
  const store = new RescheduleFormStore();
  await store.open(target);
  store.selectSlot(afternoon.start);
  return store;
}

beforeEach(() => {
  jest.resetAllMocks();
  listSlotsMock.mockResolvedValue({ slots: [current, afternoon, nextDay] });
});

test("open loads times at the visit's length, less the visit's own start", async () => {
  const store = new RescheduleFormStore();

  await store.open(target);

  expect(listSlotsMock).toHaveBeenCalledWith('p-1', 90);
  expect(store.slotsByDay).toEqual([
    { date: '2026-11-10', slots: [afternoon] },
    { date: '2026-11-11', slots: [nextDay] },
  ]);
  expect(store.isFor('r-1')).toBe(true);
  expect(store.isFor('r-2')).toBe(false);
});

test("the visit's own start can't be chosen", async () => {
  const store = new RescheduleFormStore();
  await store.open(target);

  store.selectSlot(current.start);

  expect(store.selectedSlot).toBeNull();
});

test('only the current start offered is no times, not an error', async () => {
  listSlotsMock.mockResolvedValue({ slots: [current] });
  const store = new RescheduleFormStore();

  await store.open(target);

  expect(store.isSlotsEmpty).toBe(true);
  expect(store.hasTimes).toBe(false);
  expect(store.loadError).toBeNull();
});

test('a provider who paused new jobs gives the paused state, not an error', async () => {
  listSlotsMock.mockRejectedValue(new ApiError(409, 'CONFLICT', 'Not accepting'));
  const store = new RescheduleFormStore();

  await store.open(target);

  expect(store.notAccepting).toBe(true);
  expect(store.loadError).toBeNull();
  expect(store.hasTimes).toBe(false);
});

test('a failed load is an error, and no time stays chosen', async () => {
  const store = await openedWithChoice();
  listSlotsMock.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server'));

  await store.loadSlots();

  expect(store.loadError).toBe('Could not reach the server');
  expect(store.selectedStart).toBeNull();
});

test('another day drops a time chosen on the day before', async () => {
  const store = await openedWithChoice();

  store.selectDay('2026-11-11');

  expect(store.selectedStart).toBeNull();
  expect(store.shownDay?.date).toBe('2026-11-11');
});

test("submit sends the slot's start unchanged for that visit", async () => {
  const store = await openedWithChoice();
  proposeMock.mockResolvedValue(sent);

  await expect(store.submit()).resolves.toBe(true);

  expect(proposeMock).toHaveBeenCalledWith('r-1', 'v-1', { start: '2026-11-10T14:00:00.000' });
});

// docs/decisions.md, "A form that leaves on success stays submitting": the
// screen leaves as it is, and the next open drops the sent time.
test('a sent time stays chosen and submitting until the next open', async () => {
  const store = await openedWithChoice();
  proposeMock.mockResolvedValue(sent);

  await store.submit();

  expect(store.selectedStart).toBe('2026-11-10T14:00:00.000');
  expect(store.isSubmitting).toBe(true);

  await store.open(target);

  expect(store.selectedStart).toBeNull();
  expect(store.isSubmitting).toBe(false);
});

test('the footer, button and hint follow the times and the choice', async () => {
  const store = new RescheduleFormStore();
  await store.open(target);
  expect([store.showsFooter, store.hasSelection, store.showsPickHint]).toEqual([true, false, true]);

  store.selectSlot(afternoon.start);
  expect([store.showsFooter, store.hasSelection, store.showsPickHint]).toEqual([true, true, false]);

  listSlotsMock.mockResolvedValue({ slots: [current] });
  await store.loadSlots();
  expect([store.showsFooter, store.hasSelection, store.showsPickHint]).toEqual([
    false,
    false,
    false,
  ]);
});

test('a refused time with no times left keeps the footer for its error', async () => {
  const store = await openedWithChoice();
  proposeMock.mockRejectedValue(new ApiError(400, 'VALIDATION_ERROR', 'Must be in the future'));
  listSlotsMock.mockResolvedValue({ slots: [current] });

  await store.submit();

  expect(store.hasTimes).toBe(false);
  expect([store.showsFooter, store.showsPickHint]).toEqual([true, false]);
});

test('a second tap while sending sends nothing', async () => {
  const store = await openedWithChoice();
  const answer = deferred<VisitTimeResponse>();
  proposeMock.mockReturnValue(answer.promise);

  const first = store.submit();
  await expect(store.submit()).resolves.toBe(false);
  answer.resolve(sent);
  await first;

  expect(proposeMock).toHaveBeenCalledTimes(1);
});

test('a stale time says so and reloads what is still offered', async () => {
  const store = await openedWithChoice();
  proposeMock.mockRejectedValue(new ApiError(400, 'VALIDATION_ERROR', 'Must be in the future'));
  listSlotsMock.mockResolvedValue({ slots: [nextDay] });

  await expect(store.submit()).resolves.toBe(false);

  expect(store.submitError).toBe(TIME_REFUSED_MESSAGE);
  expect(store.slotsByDay).toEqual([{ date: '2026-11-11', slots: [nextDay] }]);
  expect(store.selectedStart).toBeNull();
});

test.each([
  ['an open proposal', new ApiError(409, 'CONFLICT', 'A new time is already proposed')],
  ['a job that moved on', new ApiError(409, 'INVALID_TRANSITION', 'Only a scheduled visit')],
])('%s says the visit changed, without retrying', async (_name, error) => {
  const store = await openedWithChoice();
  proposeMock.mockRejectedValue(error);

  await store.submit();

  expect(store.submitError).toBe(TIME_NOT_SENT_MESSAGE);
  expect(proposeMock).toHaveBeenCalledTimes(1);
});

test('inside the cancel window a new time is refused, and the store says why', async () => {
  const store = await openedWithChoice();
  proposeMock.mockRejectedValue(new ApiError(409, 'CANCEL_WINDOW_CLOSED', 'Too close'));

  await expect(store.submit()).resolves.toBe(false);

  expect(store.submitError).toBe(PROPOSE_WINDOW_CLOSED_MESSAGE);
  expect(proposeMock).toHaveBeenCalledTimes(1);
});

test("times on the customer's other bookings are marked and named; this job's own never are", async () => {
  listSlotsMock.mockResolvedValue({
    slots: [
      current,
      { ...afternoon, conflictRequestId: 'r-other' },
      { ...nextDay, conflictRequestId: target.jobId },
    ],
  });
  const store = new RescheduleFormStore();
  await store.open(target);

  expect([...store.clashingStarts]).toEqual([afternoon.start]);
  expect(store.selectedClash).toBeNull();
  store.selectSlot(afternoon.start);
  expect(store.selectedClash).toBe('r-other');
  store.selectSlot(nextDay.start);
  expect(store.selectedClash).toBeNull();
});

test("a refusal for the customer's other booking says so and reloads, so the time shows as theirs", async () => {
  const store = await openedWithChoice();
  proposeMock.mockRejectedValue(
    new ApiError(409, 'CUSTOMER_TIME_CONFLICT', 'Overlaps your booking', { requestId: 'r-other' }),
  );
  listSlotsMock.mockResolvedValue({
    slots: [current, { ...afternoon, conflictRequestId: 'r-other' }, nextDay],
  });

  await expect(store.submit()).resolves.toBe(false);

  expect(store.submitError).toBe(OWN_BOOKING_MESSAGE);
  expect(store.selectedClash).toBe('r-other');
  expect(proposeMock).toHaveBeenCalledTimes(1);
});

test("the provider, refused for the customer's other booking, reads the server's text", async () => {
  const store = await openedWithChoice();
  proposeMock.mockRejectedValue(
    new ApiError(409, 'CUSTOMER_TIME_CONFLICT', 'The customer has another booking at that time.'),
  );

  await store.submit();

  expect(store.submitError).toBe('The customer has another booking at that time.');
  expect(listSlotsMock).toHaveBeenCalledTimes(1);
});

test('the same visit keeps its choice on focus; another starts from nothing', async () => {
  const store = await openedWithChoice();

  await store.open(target);
  expect(store.selectedStart).toBe(afternoon.start);

  await store.open({ ...target, visitId: 'v-2' });
  expect(store.selectedStart).toBeNull();
});

test('an older load never overwrites a newer one', async () => {
  const store = new RescheduleFormStore();
  const slow = deferred<ProviderSlotsResponse>();
  listSlotsMock.mockReturnValueOnce(slow.promise);
  const first = store.open(target);
  listSlotsMock.mockResolvedValueOnce({ slots: [nextDay] });
  await store.loadSlots();

  slow.resolve({ slots: [current, afternoon] });
  await first;

  expect(store.slotsByDay).toEqual([{ date: '2026-11-11', slots: [nextDay] }]);
});

test('sign-out clears the form and drops a send in flight', async () => {
  await rescheduleFormStore.open(target);
  rescheduleFormStore.selectSlot(afternoon.start);
  const answer = deferred<VisitTimeResponse>();
  proposeMock.mockReturnValue(answer.promise);
  const sending = rescheduleFormStore.submit();

  signOut();
  answer.resolve(sent);

  await expect(sending).resolves.toBe(false);
  expect(rescheduleFormStore.target).toBeNull();
  expect(rescheduleFormStore.slots).toEqual([]);
  expect(rescheduleFormStore.isSubmitting).toBe(false);
});
