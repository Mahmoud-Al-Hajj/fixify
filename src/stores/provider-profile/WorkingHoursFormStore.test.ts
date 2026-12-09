import { beforeEach, expect, jest, test } from '@jest/globals';

import {
  replaceOwnAvailability,
  type ReplaceOwnAvailabilityResponse,
  type WeeklyHours,
} from '@/api/providers';
import { ApiError } from '@/lib/apiClient';
import { authStore } from '@/stores/auth/AuthStore';
import { availabilityStore } from '@/stores/provider-profile/AvailabilityStore';

import { WorkingHoursFormStore, workingHoursFormStore } from './WorkingHoursFormStore';

jest.mock('@/api/providers', () => ({
  getProvider: jest.fn(),
  updateOwnProvider: jest.fn(),
  replaceOwnAvailability: jest.fn(),
}));
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn(), user: null } }));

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
  expect(store.losesStoredHours).toBe(false);
  expect(store.sameEveryDay).toBe(true);
});

test('the form opens on the stored days and window', () => {
  availabilityStore.setWorkingHours([day(1), day(2), day(3)]);
  const store = new WorkingHoursFormStore();

  store.open();

  expect(store.days).toEqual([1, 2, 3]);
  expect(store.startTime).toBe('08:00');
  expect(store.endTime).toBe('16:30');
  expect(store.sameEveryDay).toBe(true);
  expect(store.losesStoredHours).toBe(false);
});

test('hours that differ by day open per day, and are lost with one window', () => {
  availabilityStore.setWorkingHours([day(1), day(2, '10:00', '18:00')]);
  const store = new WorkingHoursFormStore();

  store.open();
  expect(store.sameEveryDay).toBe(false);
  expect(store.losesStoredHours).toBe(false);

  store.setSameEveryDay(true);
  expect(store.losesStoredHours).toBe(true);
});

test('each day opens on its stored window; a day with two keeps its first', () => {
  availabilityStore.setWorkingHours([
    day(1, '08:00', '12:00'),
    day(1, '14:00', '18:00'),
    day(3, '10:00', '16:00'),
  ]);
  const store = new WorkingHoursFormStore();

  store.open();

  expect(store.perDay[1]).toEqual({ startTime: '08:00', endTime: '12:00' });
  expect(store.perDay[3]).toEqual({ startTime: '10:00', endTime: '16:00' });
  expect(store.perDay[2]).toBeNull();
});

test('a stored day with two windows is lost per day too', () => {
  availabilityStore.setWorkingHours([day(1, '08:00', '12:00'), day(1, '14:00', '18:00')]);
  const store = new WorkingHoursFormStore();

  store.open();

  expect(store.sameEveryDay).toBe(false);
  expect(store.losesStoredHours).toBe(true);
});

test('turning same hours off gives each chosen day the shared window', () => {
  const store = new WorkingHoursFormStore();
  store.open();
  store.toggleDay(1);
  store.toggleDay(4);
  store.setStart('10:00');

  store.setSameEveryDay(false);

  expect(store.perDay[1]).toEqual({ startTime: '10:00', endTime: '17:00' });
  expect(store.perDay[4]).toEqual({ startTime: '10:00', endTime: '17:00' });
  expect(store.perDay[2]).toBeNull();
  expect(store.perDay[0]).toBeNull();
});

test('turning same hours on takes the open days and the first window from Monday', () => {
  const store = new WorkingHoursFormStore();
  store.open();
  store.setSameEveryDay(false);
  store.setDayOpen(0, true);
  store.setDayOpen(2, true);
  store.setDayStart(2, '07:00');
  store.setDayEnd(2, '15:00');

  store.setSameEveryDay(true);

  expect(store.days).toEqual([2, 0]);
  expect(store.startTime).toBe('07:00');
  expect(store.endTime).toBe('15:00');
});

test('opening a day gives it 9:00–17:00, closing it clears it', () => {
  const store = new WorkingHoursFormStore();
  store.open();
  store.setSameEveryDay(false);

  store.setDayOpen(5, true);
  expect(store.perDay[5]).toEqual({ startTime: '09:00', endTime: '17:00' });

  store.setDayOpen(5, false);
  expect(store.perDay[5]).toBeNull();
  expect(store.endOptionsFor(5)).toEqual([]);
});

test("a day's start at or after its end moves the end to the next time", () => {
  const store = new WorkingHoursFormStore();
  store.open();
  store.setSameEveryDay(false);
  store.setDayOpen(1, true);

  store.setDayStart(1, '20:30');

  expect(store.perDay[1]).toEqual({ startTime: '20:30', endTime: '21:00' });
  expect(store.endOptionsFor(1)).toEqual(['21:00', '21:30', '22:00']);
});

test('per day, submit sends each open day with its own window', async () => {
  const store = new WorkingHoursFormStore();
  store.open();
  store.setSameEveryDay(false);
  store.setDayOpen(0, true);
  store.setDayOpen(3, true);
  store.setDayEnd(3, '13:00');

  await store.submit();

  expect(replaceMock).toHaveBeenCalledWith({
    availability: [day(0, '09:00', '17:00'), day(3, '09:00', '13:00')],
  });
});

test('the end offers only times after the start, and the start never 22:00', () => {
  const store = new WorkingHoursFormStore();
  store.open();

  store.setStart('20:30');

  expect(store.endOptions).toEqual(['21:00', '21:30', '22:00']);
  expect(store.startOptions.at(-1)).toBe('21:30');
});

test('by field, the shared window reads and sets its start and end', () => {
  const store = new WorkingHoursFormStore();
  store.open();

  expect(store.timeOptions('start')).toEqual(store.startOptions);
  expect(store.selectedTime('start')).toBe('09:00');
  expect(store.selectedTime('end')).toBe('17:00');

  store.setTime('start', undefined, '20:30');
  expect(store.selectedTime('end')).toBe('21:00');
  expect(store.timeOptions('end')).toEqual(['21:00', '21:30', '22:00']);

  store.setTime('end', undefined, '22:00');
  expect(store.selectedTime('end')).toBe('22:00');
});

test('by field, one day reads and sets its own window, and a closed day has no time', () => {
  const store = new WorkingHoursFormStore();
  store.open();
  store.setSameEveryDay(false);
  store.setDayOpen(2, true);

  store.setTime('start', 2, '20:30');
  expect(store.selectedTime('start', 2)).toBe('20:30');
  expect(store.selectedTime('end', 2)).toBe('21:00');
  expect(store.timeOptions('end', 2)).toEqual(['21:00', '21:30', '22:00']);

  store.setTime('end', 2, '22:00');
  expect(store.perDay[2]).toEqual({ startTime: '20:30', endTime: '22:00' });
  expect(store.selectedTime('start')).toBe('09:00');

  expect(store.selectedTime('start', 4)).toBeNull();
  expect(store.timeOptions('end', 4)).toEqual([]);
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
});

// docs/decisions.md, "A form that leaves on success stays submitting".
test('stored hours stay submitting until the form opens again', async () => {
  const store = new WorkingHoursFormStore();
  store.open();

  expect(await store.submit()).toBe(true);
  expect(store.isSubmitting).toBe(true);

  store.open();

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

test('sign-out while saving drops the answer and clears both drafts', async () => {
  const pending = deferred<ReplaceOwnAvailabilityResponse>();
  replaceMock.mockReturnValue(pending.promise);
  workingHoursFormStore.open();
  workingHoursFormStore.toggleDay(2);
  workingHoursFormStore.setSameEveryDay(false);

  const submit = workingHoursFormStore.submit();
  signOut();
  pending.resolve({ availability: [day(2)] });

  expect(await submit).toBe(false);
  expect(workingHoursFormStore.days).toEqual([]);
  expect(workingHoursFormStore.sameEveryDay).toBe(true);
  expect(workingHoursFormStore.perDay[2]).toBeNull();
  expect(workingHoursFormStore.isSubmitting).toBe(false);
});
