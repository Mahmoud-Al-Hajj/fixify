import { beforeEach, expect, jest, test } from '@jest/globals';

import {
  replaceOwnAvailability,
  type ReplaceOwnAvailabilityResponse,
  type WeeklyHours,
} from '@/api/providers';
import { ApiError } from '@/lib/apiClient';
import { authStore } from '@/stores/AuthStore';
import { availabilityStore } from '@/stores/AvailabilityStore';

import { WorkingHoursFormStore, workingHoursFormStore } from './WorkingHoursFormStore';

jest.mock('@/api/providers', () => ({
  getProvider: jest.fn(),
  updateOwnProvider: jest.fn(),
  replaceOwnAvailability: jest.fn(),
}));
jest.mock('@/stores/AuthStore', () => ({ authStore: { onSignOut: jest.fn(), user: null } }));

const replaceMock = jest.mocked(replaceOwnAvailability);

// Captured before beforeEach resets the mocks: AvailabilityStore registers
// first, then this store.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const day = (weekday: number, startTime = '08:00', endTime = '16:30'): WeeklyHours => ({
  weekday,
  startTime,
  endTime,
});

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  jest.resetAllMocks();
  availabilityStore.reset();
  replaceMock.mockImplementation((body) => Promise.resolve({ availability: body.availability }));
});

test('with no hours yet, the form opens on 9:00–17:00 and no days', () => {
  const store = new WorkingHoursFormStore();

  store.open();

  expect(store.days).toEqual([]);
  expect(store.startTime).toBe('09:00');
  expect(store.endTime).toBe('17:00');
  expect(store.hadMixedHours).toBe(false);
});

test('the form opens on the stored days and window', () => {
  availabilityStore.setWorkingHours([day(1), day(2), day(3)]);
  const store = new WorkingHoursFormStore();

  store.open();

  expect(store.days).toEqual([1, 2, 3]);
  expect(store.startTime).toBe('08:00');
  expect(store.endTime).toBe('16:30');
  expect(store.hadMixedHours).toBe(false);
});

test('hours that differ by day are flagged', () => {
  availabilityStore.setWorkingHours([day(1), day(2, '10:00', '18:00')]);
  const store = new WorkingHoursFormStore();

  store.open();

  expect(store.hadMixedHours).toBe(true);
});

test('the end offers only times after the start, and the start never 22:00', () => {
  const store = new WorkingHoursFormStore();
  store.open();

  store.setStart('20:30');

  expect(store.endOptions).toEqual(['21:00', '21:30', '22:00']);
  expect(store.startOptions.at(-1)).toBe('21:30');
});

test('a start at or after the end moves the end to the next time', () => {
  const store = new WorkingHoursFormStore();
  store.open();

  store.setStart('17:00');
  expect(store.endTime).toBe('17:30');

  store.setStart('10:00');
  expect(store.endTime).toBe('17:30');
});

test('toggling a day adds and removes it', () => {
  const store = new WorkingHoursFormStore();
  store.open();

  store.toggleDay(5);
  store.toggleDay(1);
  store.toggleDay(5);

  expect(store.days).toEqual([1]);
  expect(store.isWorkDay(1)).toBe(true);
});

test('submit sends one window per chosen day and shows what the server stored', async () => {
  const stored = [day(1, '09:00', '17:00'), day(3, '09:00', '17:00')];
  replaceMock.mockResolvedValue({ availability: stored });
  const store = new WorkingHoursFormStore();
  store.open();
  store.toggleDay(3);
  store.toggleDay(1);

  const ok = await store.submit();

  expect(ok).toBe(true);
  expect(replaceMock).toHaveBeenCalledWith({
    availability: [day(1, '09:00', '17:00'), day(3, '09:00', '17:00')],
  });
  expect(availabilityStore.workingHours).toEqual(stored);
  expect(store.isSubmitting).toBe(false);
});

test('no days clears the hours', async () => {
  const store = new WorkingHoursFormStore();
  store.open();

  await store.submit();

  expect(replaceMock).toHaveBeenCalledWith({ availability: [] });
});

test("a refused save keeps the form and shows the server's message", async () => {
  replaceMock.mockRejectedValue(
    new ApiError(400, 'VALIDATION_FAILED', 'Working hours overlap on weekday 1'),
  );
  availabilityStore.setWorkingHours([day(1)]);
  const store = new WorkingHoursFormStore();
  store.open();

  const ok = await store.submit();

  expect(ok).toBe(false);
  expect(store.error).not.toBeNull();
  expect(store.days).toEqual([1]);
  expect(availabilityStore.workingHours).toEqual([day(1)]);
});

test('a second submit while saving sends nothing', async () => {
  replaceMock.mockReturnValue(deferred<ReplaceOwnAvailabilityResponse>().promise);
  const store = new WorkingHoursFormStore();
  store.open();

  void store.submit();
  const second = await store.submit();

  expect(second).toBe(false);
  expect(replaceMock).toHaveBeenCalledTimes(1);
});

test('sign-out while saving drops the answer and clears the form', async () => {
  const pending = deferred<ReplaceOwnAvailabilityResponse>();
  replaceMock.mockReturnValue(pending.promise);
  workingHoursFormStore.open();
  workingHoursFormStore.toggleDay(2);

  const submit = workingHoursFormStore.submit();
  signOut();
  pending.resolve({ availability: [day(2)] });

  expect(await submit).toBe(false);
  expect(workingHoursFormStore.days).toEqual([]);
  expect(workingHoursFormStore.isSubmitting).toBe(false);
});
