import { beforeEach, expect, jest, test } from '@jest/globals';

import {
  getProvider,
  listProviderSlots,
  type ProviderDetails,
  type ProviderDetailsResponse,
  type ProviderSlotsResponse,
  type Slot,
} from '@/api/providers';
import { ApiError } from '@/lib/apiClient';
import { openDialer } from '@/lib/phone';
import { authStore } from '@/stores/auth/AuthStore';

import { ProviderProfileStore, providerProfileStore } from './ProviderProfileStore';

jest.mock('@/api/providers', () => ({ getProvider: jest.fn(), listProviderSlots: jest.fn() }));
jest.mock('@/lib/phone', () => ({ openDialer: jest.fn() }));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn(), user: null } }));

const getProviderMock = jest.mocked(getProvider);
const listProviderSlotsMock = jest.mocked(listProviderSlots);
const openDialerMock = jest.mocked(openDialer);

// Captured before beforeEach resets the mocks: the module registers its
// reset once, when it is first imported.
const signOut = jest.mocked(authStore.onSignOut).mock.calls[0][0];

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';
const NOT_FOUND_MESSAGE = "This provider couldn't be found.";
const VALIDATION_MESSAGE =
  "Some of the details you entered aren't valid. Check them and try again.";

const NOUR = 'p-nour';
const ELIE = 'p-elie';

function details(overrides: Partial<ProviderDetails> = {}): ProviderDetails {
  return {
    id: NOUR,
    fullName: 'Nour Khalil',
    avatarUrl: null,
    area: 'Beirut',
    yearsExperience: 1,
    isAccepting: true,
    bio: null,
    phone: '+961 3 555 012',
    categories: [{ id: 1, name: 'Electrician', baseRate: '60.00' }],
    rating: { average: 5, count: 1 },
    reviews: [{ id: 'r-1', rating: 5, comment: 'Quick', createdAt: '2026-10-17T10:19:42.320' }],
    availability: [{ weekday: 0, startTime: '14:00', endTime: '18:00' }],
    ...overrides,
  };
}

function slot(start: string, end: string): Slot {
  return { start, end, conflictRequestId: null };
}

const sun14 = slot('2026-10-18T14:00:00.000', '2026-10-18T15:00:00.000');
const sun15 = slot('2026-10-18T15:00:00.000', '2026-10-18T16:00:00.000');
const mon14 = slot('2026-10-19T14:00:00.000', '2026-10-19T15:00:00.000');

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  jest.resetAllMocks();
  getProviderMock.mockResolvedValue({ provider: details() });
  listProviderSlotsMock.mockResolvedValue({ slots: [sun14, sun15, mon14] });
  openDialerMock.mockResolvedValue();
});

test('open loads the profile and one-hour slots', async () => {
  const store = new ProviderProfileStore();

  await store.open(NOUR);

  expect(getProviderMock).toHaveBeenCalledWith(NOUR);
  expect(listProviderSlotsMock).toHaveBeenCalledWith(NOUR, 60);
  expect(store.profile).toEqual(details());
  expect(store.slots).toEqual([sun14, sun15, mon14]);
  expect(store.isLoading).toBe(false);
  expect(store.slotsLoading).toBe(false);
  expect(store.error).toBeNull();
  expect(store.slotsError).toBeNull();
});

test('slots are grouped by the day they start', async () => {
  const store = new ProviderProfileStore();

  await store.open(NOUR);

  expect(store.slotsByDay).toEqual([
    { date: '2026-10-18', slots: [sun14, sun15] },
    { date: '2026-10-19', slots: [mon14] },
  ]);
});

test('rateFor gives the rate for one of the trades', async () => {
  getProviderMock.mockResolvedValue({
    provider: details({
      categories: [
        { id: 1, name: 'Electrician', baseRate: '60.00' },
        { id: 7, name: 'Generator & Solar', baseRate: null },
      ],
    }),
  });
  const store = new ProviderProfileStore();
  expect(store.rateFor(1)).toBeNull();

  await store.open(NOUR);

  expect(store.rateFor(1)).toBe('60.00');
  expect(store.rateFor(7)).toBeNull();
  expect(store.rateFor(2)).toBeNull();
});

test('no free time is empty', async () => {
  listProviderSlotsMock.mockResolvedValue({ slots: [] });
  const store = new ProviderProfileStore();

  await store.open(NOUR);

  expect(store.isSlotsEmpty).toBe(true);
  expect(store.slotsByDay).toEqual([]);
});

test('setDuration clears the slots and asks again for that length only', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  const next = deferred<ProviderSlotsResponse>();
  listProviderSlotsMock.mockReturnValueOnce(next.promise);

  const changing = store.setDuration(240);

  expect(store.durationMinutes).toBe(240);
  expect(store.slots).toEqual([]);
  expect(store.slotsLoaded).toBe(false);
  next.resolve({ slots: [slot('2026-10-18T14:00:00.000', '2026-10-18T18:00:00.000')] });
  await changing;
  expect(listProviderSlotsMock).toHaveBeenLastCalledWith(NOUR, 240);
  expect(getProviderMock).toHaveBeenCalledTimes(1);
  expect(store.slots).toHaveLength(1);
});

test('choosing the current length again does not ask', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);

  await store.setDuration(60);

  expect(listProviderSlotsMock).toHaveBeenCalledTimes(1);
});

test('opening the same provider again keeps what is shown while it refetches', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  await store.setDuration(120);
  const next = deferred<ProviderDetailsResponse>();
  getProviderMock.mockReturnValueOnce(next.promise);

  const reopening = store.open(NOUR);

  expect(store.profile).toEqual(details());
  expect(store.durationMinutes).toBe(120);
  next.resolve({ provider: details({ bio: 'Licensed electrician' }) });
  await reopening;
  expect(store.profile?.bio).toBe('Licensed electrician');
  expect(listProviderSlotsMock).toHaveBeenLastCalledWith(NOUR, 120);
});

test('another provider starts from nothing at the default length', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  await store.setDuration(180);
  getProviderMock.mockReturnValueOnce(deferred<ProviderDetailsResponse>().promise);
  listProviderSlotsMock.mockReturnValueOnce(deferred<ProviderSlotsResponse>().promise);

  void store.open(ELIE);

  expect(store.providerId).toBe(ELIE);
  expect(store.profile).toBeNull();
  expect(store.slots).toEqual([]);
  expect(store.durationMinutes).toBe(60);
  expect(listProviderSlotsMock).toHaveBeenLastCalledWith(ELIE, 60);
});

test('an older profile arriving last does not overwrite the newer one', async () => {
  const first = deferred<ProviderDetailsResponse>();
  const second = deferred<ProviderDetailsResponse>();
  getProviderMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  const store = new ProviderProfileStore();

  const firstOpen = store.open(NOUR);
  const secondOpen = store.open(ELIE);
  second.resolve({ provider: details({ id: ELIE, fullName: 'Elie Nassar' }) });
  await secondOpen;
  first.resolve({ provider: details() });
  await firstOpen;

  expect(store.profile?.fullName).toBe('Elie Nassar');
  expect(store.isLoading).toBe(false);
});

test('older slots arriving last do not overwrite the newer length', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  const twoHours = deferred<ProviderSlotsResponse>();
  const threeHours = deferred<ProviderSlotsResponse>();
  listProviderSlotsMock
    .mockReturnValueOnce(twoHours.promise)
    .mockReturnValueOnce(threeHours.promise);

  const first = store.setDuration(120);
  const second = store.setDuration(180);
  threeHours.resolve({ slots: [mon14] });
  await second;
  twoHours.resolve({ slots: [sun14, sun15] });
  await first;

  expect(store.durationMinutes).toBe(180);
  expect(store.slots).toEqual([mon14]);
  expect(store.slotsLoading).toBe(false);
});

test('a missing provider has its own message, for the profile and the slots', async () => {
  const notFound = new ApiError(404, 'NOT_FOUND', 'Provider not found');
  getProviderMock.mockRejectedValue(notFound);
  listProviderSlotsMock.mockRejectedValue(notFound);
  const store = new ProviderProfileStore();

  await store.open(NOUR);

  expect(store.error).toBe(NOT_FOUND_MESSAGE);
  expect(store.slotsError).toBe(NOT_FOUND_MESSAGE);
  expect(store.profile).toBeNull();
});

test('other failures go through the usual mapping', async () => {
  getProviderMock.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  listProviderSlotsMock.mockRejectedValue(
    new ApiError(400, 'VALIDATION_FAILED', 'durationMinutes: Too small'),
  );
  const store = new ProviderProfileStore();

  await store.open(NOUR);

  expect(store.error).toBe('Could not reach');
  expect(store.slotsError).toBe(VALIDATION_MESSAGE);
  expect(store.notAccepting).toBe(false);
});

test('a provider not taking jobs is a state of its own, not an error', async () => {
  listProviderSlotsMock.mockRejectedValue(
    new ApiError(409, 'CONFLICT', 'This provider is not currently accepting requests'),
  );
  const store = new ProviderProfileStore();

  await store.open(NOUR);

  expect(store.notAccepting).toBe(true);
  expect(store.slotsError).toBeNull();
  expect(store.slotsLoading).toBe(false);
  expect(store.profile).toEqual(details());

  listProviderSlotsMock.mockResolvedValue({ slots: [sun14] });
  await store.refresh();
  expect(store.notAccepting).toBe(false);
  expect(store.slots).toEqual([sun14]);
});

test.each([
  ['a trade rate', details({ categories: [{ id: 1, name: 'Electrician', baseRate: '60' }] })],
  [
    'a review time',
    details({
      reviews: [{ id: 'r-1', rating: 5, comment: null, createdAt: '2026-10-17T10:19:42.320Z' }],
    }),
  ],
])('a profile with a malformed %s is the generic error', async (_, broken) => {
  getProviderMock.mockResolvedValue({ provider: broken });
  const store = new ProviderProfileStore();

  await store.open(NOUR);

  expect(store.error).toBe(GENERIC_MESSAGE);
  expect(store.profile).toBeNull();
  expect(store.slots).toEqual([sun14, sun15, mon14]);
});

test('slots with a malformed time are the generic error in the slots section', async () => {
  listProviderSlotsMock.mockResolvedValue({
    slots: [sun14, slot('2026-10-18 15:00:00.000', '2026-10-18T16:00:00.000')],
  });
  const store = new ProviderProfileStore();

  await store.open(NOUR);

  expect(store.slotsError).toBe(GENERIC_MESSAGE);
  expect(store.slots).toEqual([]);
  expect(store.slotsLoaded).toBe(false);
  expect(store.profile).toEqual(details());
  expect(store.error).toBeNull();
});

test('call opens the dialer with the provider number', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);

  await store.call();

  expect(openDialerMock).toHaveBeenCalledWith('+961 3 555 012');
  expect(store.callError).toBeNull();
});

test('a dialer that will not open is reported with the number', async () => {
  openDialerMock.mockRejectedValue(new Error('No Activity found to handle Intent'));
  const store = new ProviderProfileStore();
  await store.open(NOUR);

  await store.call();

  expect(store.callError).toBe("Couldn't open your phone app. The number is +961 3 555 012.");

  openDialerMock.mockResolvedValue();
  await store.call();
  expect(store.callError).toBeNull();
});

test('only an offered slot can be chosen', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);

  store.selectSlot('2026-10-30T09:00:00.000');
  expect(store.selectedSlot).toBeNull();
  expect(store.hasSelection).toBe(false);

  store.selectSlot(sun15.start);
  expect(store.selectedSlot).toEqual(sun15);
  expect(store.hasSelection).toBe(true);
});

test("times clashing with the customer's own bookings are marked and name that booking", async () => {
  listProviderSlotsMock.mockResolvedValue({
    slots: [
      { ...sun14, conflictRequestId: 'r-other' },
      { ...sun15, conflictRequestId: 'r-moving' },
      { ...mon14, conflictRequestId: null },
    ],
  });
  const store = new ProviderProfileStore();
  await store.open(NOUR);

  expect([...store.clashingStarts(null)]).toEqual([sun14.start, sun15.start]);
  // Changing r-moving's time: its own time never clashes with itself.
  expect([...store.clashingStarts('r-moving')]).toEqual([sun14.start]);

  expect(store.selectedClash(null)).toBeNull();
  store.selectSlot(sun14.start);
  expect(store.selectedClash(null)).toBe('r-other');
  store.selectSlot(sun15.start);
  expect(store.selectedClash('r-moving')).toBeNull();
  store.selectSlot(mon14.start);
  expect(store.selectedClash(null)).toBeNull();
});

test('a slot without conflictRequestId is malformed, never read as a clash', async () => {
  listProviderSlotsMock.mockResolvedValue({
    slots: [{ start: sun14.start, end: sun14.end } as Slot],
  });
  const store = new ProviderProfileStore();
  await store.open(NOUR);

  expect(store.slots).toEqual([]);
  expect(store.slotsError).toBe(GENERIC_MESSAGE);
});

test('the first day is shown; choosing a slot shows its day', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  expect(store.shownDay?.date).toBe('2026-10-18');

  store.selectSlot(mon14.start);

  expect(store.shownDay).toEqual({ date: '2026-10-19', slots: [mon14] });
});

test('another day drops a slot chosen on the one before; the same day keeps it', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  store.selectSlot(sun15.start);

  store.selectDay('2026-10-18');
  expect(store.selectedSlotStart).toBe(sun15.start);

  store.selectDay('2026-10-19');
  expect(store.selectedSlotStart).toBeNull();
  expect(store.shownDay?.date).toBe('2026-10-19');
});

test('a day that loses its times falls back to the first day', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  store.selectDay('2026-10-19');
  listProviderSlotsMock.mockResolvedValue({ slots: [sun14] });

  await store.refresh();

  expect(store.shownDay?.date).toBe('2026-10-18');
});

test('no slots, no day shown', async () => {
  listProviderSlotsMock.mockResolvedValue({ slots: [] });
  const store = new ProviderProfileStore();

  await store.open(NOUR);

  expect(store.shownDay).toBeNull();
});

// Eight half-hourly one-hour times on Sunday from 08:00.
function sundayAt(minutes: number): string {
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return `2026-10-18T${hh}:${mm}:00.000`;
}
const sunday = Array.from({ length: 8 }, (_, i) =>
  slot(sundayAt(8 * 60 + i * 30), sundayAt(9 * 60 + i * 30)),
);

test('a day with up to six times shows them all', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);

  expect(store.shownTimes).toEqual({ slots: [sun14, sun15], hiddenCount: 0 });
});

test('a longer day shows its first six until Show all; that day stays open', async () => {
  listProviderSlotsMock.mockResolvedValue({ slots: [...sunday, mon14] });
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  expect(store.shownTimes).toEqual({ slots: sunday.slice(0, 6), hiddenCount: 2 });

  store.showAllTimes();
  expect(store.shownTimes).toEqual({ slots: sunday, hiddenCount: 0 });

  store.selectDay('2026-10-19');
  store.selectDay('2026-10-18');
  expect(store.shownTimes.hiddenCount).toBe(0);
});

test('a chosen time past the first six keeps the whole day shown', async () => {
  listProviderSlotsMock.mockResolvedValue({ slots: sunday });
  const store = new ProviderProfileStore();
  await store.open(NOUR);

  store.selectSlot(sunday[7].start);

  expect(store.shownTimes).toEqual({ slots: sunday, hiddenCount: 0 });
});

test('a new length collapses the times again', async () => {
  listProviderSlotsMock.mockResolvedValue({ slots: sunday });
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  store.showAllTimes();

  await store.setDuration(120);

  expect(store.shownTimes.hiddenCount).toBe(2);
});

test('a new length clears the chosen slot', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  store.selectSlot(sun14.start);

  await store.setDuration(120);

  expect(store.selectedSlotStart).toBeNull();
  expect(store.selectedDate).toBeNull();
});

test('a refetch keeps the chosen slot only while it is still offered', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  store.selectSlot(sun15.start);

  listProviderSlotsMock.mockResolvedValue({ slots: [sun15, mon14] });
  await store.refresh();
  expect(store.selectedSlot).toEqual(sun15);

  listProviderSlotsMock.mockResolvedValue({ slots: [mon14] });
  await store.refresh();
  expect(store.selectedSlotStart).toBeNull();
});

test.each([
  ['the provider stops taking jobs', new ApiError(409, 'CONFLICT', 'Not accepting')],
  ['the slots fail to load', new ApiError(0, 'NETWORK_ERROR', 'Could not reach')],
])('the chosen slot is cleared when %s', async (_, failure) => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  store.selectSlot(sun14.start);
  listProviderSlotsMock.mockRejectedValue(failure);

  await store.refresh();

  expect(store.selectedSlotStart).toBeNull();
});

test('another provider clears the chosen slot', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  store.selectSlot(sun14.start);
  getProviderMock.mockReturnValueOnce(deferred<ProviderDetailsResponse>().promise);

  void store.open(ELIE);

  expect(store.selectedSlotStart).toBeNull();
});

test('canBook needs a trade the provider offers', async () => {
  const store = new ProviderProfileStore();
  expect(store.canBook(1)).toBe(false);
  await store.open(NOUR);

  expect(store.canBook(1)).toBe(true);
  expect(store.canBook(2)).toBe(false);
  expect(store.canBook(null)).toBe(false);
});

test('a provider cannot book their own profile', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  authStore.user = {
    id: NOUR,
    fullName: 'Nour Khalil',
    email: 'nour@example.com',
    phone: '+961 3 555 012',
    avatarUrl: null,
    isProvider: true,
  };

  try {
    expect(store.isOwnProfile).toBe(true);
    expect(store.canBook(1)).toBe(false);
    store.selectSlot(sun14.start);
    expect(store.bookingDraft(1)).toBeNull();
  } finally {
    authStore.user = null;
  }
});

test('bookingDraft is the chosen slot at the chosen length', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR);
  await store.setDuration(120);
  expect(store.bookingDraft(1)).toBeNull();

  store.selectSlot(sun14.start);

  expect(store.bookingDraft(1)).toEqual({
    providerId: NOUR,
    providerName: 'Nour Khalil',
    categoryId: 1,
    categoryName: 'Electrician',
    start: sun14.start,
    end: sun14.end,
    durationMinutes: 120,
    intakeSessionId: null,
  });
  expect(store.bookingDraft(2)).toBeNull();
  expect(store.bookingDraft(null)).toBeNull();
});

test('a session booking fixes the length; a plain visit afterwards goes back to the default', async () => {
  const store = new ProviderProfileStore();
  await store.open(NOUR, 45);

  expect(listProviderSlotsMock).toHaveBeenLastCalledWith(NOUR, 45);
  store.selectSlot(sun14.start);
  expect(store.bookingDraft(1, 'session-1')).toMatchObject({
    durationMinutes: 45,
    intakeSessionId: 'session-1',
  });

  await store.open(NOUR);

  expect(store.durationMinutes).toBe(60);
  expect(listProviderSlotsMock).toHaveBeenLastCalledWith(NOUR, 60);
});

test('call before the profile has loaded does nothing', async () => {
  const store = new ProviderProfileStore();

  await store.call();

  expect(openDialerMock).not.toHaveBeenCalled();
});

test('refresh before any provider is opened does nothing', async () => {
  const store = new ProviderProfileStore();

  await store.refresh();

  expect(getProviderMock).not.toHaveBeenCalled();
  expect(listProviderSlotsMock).not.toHaveBeenCalled();
});

test('sign-out clears everything and drops responses still in flight', async () => {
  await providerProfileStore.open(NOUR);
  await providerProfileStore.setDuration(240);
  openDialerMock.mockRejectedValue(new Error('No Activity found'));
  await providerProfileStore.call();
  const profile = deferred<ProviderDetailsResponse>();
  const slots = deferred<ProviderSlotsResponse>();
  getProviderMock.mockReturnValueOnce(profile.promise);
  listProviderSlotsMock.mockReturnValueOnce(slots.promise);
  const refreshing = providerProfileStore.refresh();

  signOut();
  profile.resolve({ provider: details() });
  slots.resolve({ slots: [sun14] });
  await refreshing;

  expect(providerProfileStore.providerId).toBeNull();
  expect(providerProfileStore.profile).toBeNull();
  expect(providerProfileStore.slots).toEqual([]);
  expect(providerProfileStore.durationMinutes).toBe(60);
  expect(providerProfileStore.isLoading).toBe(false);
  expect(providerProfileStore.slotsLoading).toBe(false);
  expect(providerProfileStore.callError).toBeNull();
  expect(providerProfileStore.notAccepting).toBe(false);
});
