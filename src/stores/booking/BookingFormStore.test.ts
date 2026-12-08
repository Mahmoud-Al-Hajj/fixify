import { beforeEach, expect, jest, test } from '@jest/globals';

import {
  createRequest,
  getReturnMatch,
  type CreateRequestResponse,
  type ReturnMatchResponse,
  type ServiceRequest,
} from '@/api/requests';
import { formatDayAtTime } from '@/lib/dateTime';
import { ApiError } from '@/lib/apiClient';
import { confirmHaptic } from '@/lib/haptics';
import { authStore } from '@/stores/auth/AuthStore';
import type { BookingDraft } from '@/stores/booking/ProviderProfileStore';

import { BookingFormStore, bookingFormStore } from './BookingFormStore';

jest.mock('@/api/requests', () => ({
  createRequest: jest.fn(),
  getReturnMatch: jest.fn(),
  // Plain logic over the error, kept real.
  conflictingRequestId:
    jest.requireActual<typeof import('@/api/requests')>('@/api/requests').conflictingRequestId,
}));
// Only the shared copy is used; the real module would build a profile store.
jest.mock('@/stores/booking/ProviderProfileStore', () => ({
  PROVIDER_NOT_FOUND_MESSAGE: "This provider couldn't be found.",
}));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));
jest.mock('@/lib/haptics', () => ({ confirmHaptic: jest.fn() }));

const createRequestMock = jest.mocked(createRequest);
const hapticMock = jest.mocked(confirmHaptic);

// Captured before beforeEach resets the mocks: the module registers its
// reset once, when it is first imported.
const signOut = jest.mocked(authStore.onSignOut).mock.calls[0][0];

const draft: BookingDraft = {
  providerId: 'p-nour',
  providerName: 'Nour Khalil',
  categoryId: 1,
  categoryName: 'Electrician',
  start: '2026-10-19T14:00:00.000',
  end: '2026-10-19T16:00:00.000',
  durationMinutes: 120,
  intakeSessionId: null,
};

const created: ServiceRequest = {
  id: 'r-1',
  customerId: 'c-1',
  providerId: 'p-nour',
  categoryId: 1,
  intakeSessionId: null,
  serviceType: null,
  description: 'Kitchen socket sparks',
  addressText: 'Hamra, Bliss St',
  latitude: null,
  longitude: null,
  addressDetails: null,
  requestedStart: '2026-10-19T14:00:00.000',
  estimatedDurationMinutes: 120,
  isUrgent: true,
  status: 'pending',
  price: null,
  revisedPrice: null,
  priceStatus: 'none',
  paidAt: null,
  createdAt: '2026-10-18T11:28:09.207',
  respondedAt: null,
  completedAt: null,
  rejectReason: null,
  returnOfRequestId: null,
};

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function filledStore(): BookingFormStore {
  const store = new BookingFormStore();
  store.begin(draft);
  store.setDescription('  Kitchen socket sparks  ');
  store.setAddress(' Hamra, Bliss St ');
  return store;
}

beforeEach(() => {
  jest.resetAllMocks();
  createRequestMock.mockResolvedValue({ request: created });
});

test('with no draft there is nothing to book', async () => {
  const store = new BookingFormStore();

  await store.submit();

  expect(store.hasDraft).toBe(false);
  expect(createRequestMock).not.toHaveBeenCalled();
  expect(store.showErrors).toBe(false);
});

test('empty fields are shown as errors and nothing is sent', async () => {
  const store = new BookingFormStore();
  store.begin(draft);
  store.setDescription('   ');
  expect(store.descriptionError).toBeUndefined();

  await store.submit();

  expect(store.descriptionError).toBe('Describe the problem');
  expect(store.addressError).toBe('Address is required');
  expect(createRequestMock).not.toHaveBeenCalled();
});

test('fields over the server limits are errors', async () => {
  const store = new BookingFormStore();
  store.begin(draft);
  store.setDescription('a'.repeat(2001));
  store.setAddress('a'.repeat(301));

  await store.submit();

  expect(store.descriptionError).toBe('Description must be 2000 characters or fewer');
  expect(store.addressError).toBe('Address must be 300 characters or fewer');
  expect(createRequestMock).not.toHaveBeenCalled();

  store.setDescription(` ${'a'.repeat(2000)} `);
  store.setAddress(` ${'a'.repeat(300)} `);
  expect(store.isValid).toBe(true);
});

test('submit sends the draft and the trimmed fields, and keeps the 201', async () => {
  const store = filledStore();
  store.toggleUrgent();

  await store.submit();

  expect(createRequestMock).toHaveBeenCalledWith({
    providerId: 'p-nour',
    categoryId: 1,
    description: 'Kitchen socket sparks',
    addressText: 'Hamra, Bliss St',
    requestedStart: '2026-10-19T14:00:00.000',
    estimatedDurationMinutes: 120,
    isUrgent: true,
  });
  expect(store.created).toEqual(created);
  expect(store.isSubmitting).toBe(false);
  expect(store.error).toBeNull();
  expect(hapticMock).toHaveBeenCalledTimes(1);
});

test('from a session, no description is asked for and only the session shape is sent', async () => {
  createRequestMock.mockResolvedValue({ request: created });
  const store = new BookingFormStore();
  store.begin({ ...draft, intakeSessionId: 'session-1' });
  store.setAddress(' Hamra, Bliss St ');

  expect(store.isFromSession).toBe(true);
  await store.submit();

  expect(store.descriptionError).toBeUndefined();
  expect(createRequestMock).toHaveBeenCalledWith({
    intakeSessionId: 'session-1',
    providerId: 'p-nour',
    categoryId: 1,
    addressText: 'Hamra, Bliss St',
    requestedStart: '2026-10-19T14:00:00.000',
    isUrgent: false,
  });
  expect(store.created).toEqual(created);
});

test('a session booked meanwhile gets a plain message, not "not taking jobs"', async () => {
  createRequestMock.mockRejectedValue(
    new ApiError(409, 'SESSION_ALREADY_BOOKED', 'This problem has already been booked'),
  );
  const store = new BookingFormStore();
  store.begin({ ...draft, intakeSessionId: 'session-1' });
  store.setAddress('Hamra');

  await store.submit();

  expect(store.error).toBe('This problem has already been booked.');
  expect(store.created).toBeNull();
});

test('a second tap while booking sends nothing more', async () => {
  const pending = deferred<CreateRequestResponse>();
  createRequestMock.mockReturnValueOnce(pending.promise);
  const store = filledStore();

  const first = store.submit();
  const second = store.submit();
  expect(store.isSubmitting).toBe(true);
  pending.resolve({ request: created });
  await Promise.all([first, second]);

  expect(createRequestMock).toHaveBeenCalledTimes(1);
});

test('once booked, booking again sends nothing', async () => {
  const store = filledStore();
  await store.submit();

  await store.submit();

  expect(createRequestMock).toHaveBeenCalledTimes(1);
});

test.each([
  [
    'a provider not taking jobs',
    new ApiError(409, 'CONFLICT', 'This provider is not currently accepting requests'),
    "This provider isn't taking new jobs right now.",
  ],
  [
    'a time the provider already has held',
    new ApiError(409, 'SLOT_HELD', 'That time overlaps another booking with this provider.'),
    'This time was just taken. Go back and choose another time.',
  ],
  [
    'a missing provider',
    new ApiError(404, 'NOT_FOUND', 'Provider not found'),
    "This provider couldn't be found.",
  ],
  [
    'a refused booking',
    new ApiError(400, 'VALIDATION_FAILED', 'requestedStart must be in the future'),
    "We couldn't book this time. Go back and choose a time again.",
  ],
  [
    'a network failure',
    new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.'),
    'Could not reach the server.',
  ],
])('%s is reported and the form is kept', async (_, failure, message) => {
  createRequestMock.mockRejectedValue(failure);
  const store = filledStore();
  store.toggleUrgent();

  await store.submit();

  expect(store.error).toBe(message);
  expect(store.created).toBeNull();
  expect(store.isSubmitting).toBe(false);
  expect(store.draft).toEqual(draft);
  expect(store.description).toBe('  Kitchen socket sparks  ');
  expect(store.address).toBe(' Hamra, Bliss St ');
  expect(store.isUrgent).toBe(true);
  expect(hapticMock).not.toHaveBeenCalled();

  createRequestMock.mockResolvedValue({ request: created });
  await store.submit();
  expect(store.created).toEqual(created);
  expect(store.error).toBeNull();
  expect(hapticMock).toHaveBeenCalledTimes(1);
});

test('a clash with their own booking names it, until another time is chosen', async () => {
  createRequestMock.mockRejectedValue(
    new ApiError(409, 'CUSTOMER_TIME_CONFLICT', 'Overlaps your booking', { requestId: 'r-first' }),
  );
  const store = filledStore();

  await store.submit();

  expect(store.error).toBe('You already have a booking at this time.');
  expect(store.conflictRequestId).toBe('r-first');
  expect(store.created).toBeNull();

  store.begin({ ...draft, start: '2026-10-20T14:00:00.000', end: '2026-10-20T16:00:00.000' });
  expect(store.conflictRequestId).toBeNull();
  expect(store.error).toBeNull();
});

test('any other refusal names no booking', async () => {
  createRequestMock.mockRejectedValue(new ApiError(409, 'SLOT_HELD', 'Held'));
  const store = filledStore();

  await store.submit();

  expect(store.conflictRequestId).toBeNull();
});

test('choosing another time keeps what was typed', () => {
  const store = filledStore();

  store.begin({ ...draft, start: '2026-10-20T14:00:00.000', end: '2026-10-20T16:00:00.000' });

  expect(store.draft?.start).toBe('2026-10-20T14:00:00.000');
  expect(store.description).toBe('  Kitchen socket sparks  ');
  expect(store.address).toBe(' Hamra, Bliss St ');
});

test('after a booking, the next one starts empty', async () => {
  const store = filledStore();
  store.toggleUrgent();
  await store.submit();

  store.begin(draft);

  expect(store.created).toBeNull();
  expect(store.description).toBe('');
  expect(store.address).toBe('');
  expect(store.isUrgent).toBe(false);
});

test('a new session presets its suggested urgency', () => {
  const store = new BookingFormStore();

  store.begin({ ...draft, intakeSessionId: 'session-1' }, true);

  expect(store.isUrgent).toBe(true);
});

test('unticking Urgent survives choosing another time in the same session', () => {
  const store = new BookingFormStore();
  store.begin({ ...draft, intakeSessionId: 'session-1' }, true);
  store.toggleUrgent();

  store.begin({ ...draft, intakeSessionId: 'session-1', start: '2026-10-20T14:00:00.000' }, true);

  expect(store.isUrgent).toBe(false);
});

test('another session replaces the urgency; a plain search keeps what was chosen', () => {
  const store = new BookingFormStore();
  store.begin({ ...draft, intakeSessionId: 'session-1' }, true);

  store.begin({ ...draft, intakeSessionId: 'session-2' }, false);
  expect(store.isUrgent).toBe(false);

  store.toggleUrgent();
  store.begin(draft);
  expect(store.isUrgent).toBe(true);
});

test('leaving keeps the form until a booking went through, then clears it', async () => {
  const store = filledStore();

  store.leave();
  expect(store.draft).toEqual(draft);
  expect(store.description).toBe('  Kitchen socket sparks  ');

  await store.submit();
  store.leave();
  expect(store.hasDraft).toBe(false);
  expect(store.created).toBeNull();
  expect(store.description).toBe('');
  expect(store.address).toBe('');
});

test('sign-out clears the booking and drops one still in flight', async () => {
  const pending = deferred<CreateRequestResponse>();
  createRequestMock.mockReturnValueOnce(pending.promise);
  bookingFormStore.begin(draft);
  bookingFormStore.setDescription('Kitchen socket sparks');
  bookingFormStore.setAddress('Hamra, Bliss St');
  const booking = bookingFormStore.submit();

  signOut();
  pending.resolve({ request: created });
  await booking;

  expect(bookingFormStore.hasDraft).toBe(false);
  expect(bookingFormStore.created).toBeNull();
  expect(bookingFormStore.description).toBe('');
  expect(bookingFormStore.address).toBe('');
  expect(bookingFormStore.isSubmitting).toBe(false);
});

const hamra = { latitude: 33.8961, longitude: 35.4783 };

test('a pin is kept to 6 decimals', () => {
  const store = filledStore();

  store.setPin({ latitude: 33.89610049, longitude: 35.47829951 });

  expect(store.pin).toEqual(hamra);
});

test('a pin outside the bounds is ignored', () => {
  const store = filledStore();
  store.setPin(hamra);

  store.setPin({ latitude: 34.9, longitude: 33.4 });

  expect(store.pin).toEqual(hamra);
});

test('choosing another time keeps the pin; after a booking, it goes', async () => {
  const store = filledStore();
  store.setPin(hamra);

  store.begin({ ...draft, start: '2026-10-20T14:00:00.000' });
  expect(store.pin).toEqual(hamra);

  await store.submit();
  store.begin(draft);
  expect(store.pin).toBeNull();
});

test('the pin and the trimmed directions are sent with the booking', async () => {
  const store = filledStore();
  store.setPin(hamra);
  store.setAddressDetails('  Building 12, 3rd floor, next to the bakery  ');

  await store.submit();

  expect(createRequestMock).toHaveBeenCalledWith({
    providerId: 'p-nour',
    categoryId: 1,
    description: 'Kitchen socket sparks',
    addressText: 'Hamra, Bliss St',
    latitude: 33.8961,
    longitude: 35.4783,
    addressDetails: 'Building 12, 3rd floor, next to the bakery',
    requestedStart: '2026-10-19T14:00:00.000',
    estimatedDurationMinutes: 120,
    isUrgent: false,
  });
});

test('from a session, the pin and directions are sent too', async () => {
  const store = new BookingFormStore();
  store.begin({ ...draft, intakeSessionId: 'session-1' });
  store.setAddress('Hamra, Bliss St');
  store.setPin(hamra);
  store.setAddressDetails('3rd floor');

  await store.submit();

  expect(createRequestMock).toHaveBeenCalledWith({
    intakeSessionId: 'session-1',
    providerId: 'p-nour',
    categoryId: 1,
    addressText: 'Hamra, Bliss St',
    latitude: 33.8961,
    longitude: 35.4783,
    addressDetails: '3rd floor',
    requestedStart: '2026-10-19T14:00:00.000',
    isUrgent: false,
  });
});

test('without a pin or directions, neither is sent', async () => {
  const store = filledStore();
  store.setAddressDetails('   ');

  await store.submit();

  const body = createRequestMock.mock.calls[0][0];
  expect(body).not.toHaveProperty('latitude');
  expect(body).not.toHaveProperty('longitude');
  expect(body).not.toHaveProperty('addressDetails');
});

test('directions over 300 characters are an error and nothing is sent', async () => {
  const store = filledStore();
  store.setAddressDetails('a'.repeat(301));
  expect(store.addressDetailsError).toBeUndefined();

  await store.submit();

  expect(store.addressDetailsError).toBe('Directions must be 300 characters or fewer');
  expect(createRequestMock).not.toHaveBeenCalled();

  store.setAddressDetails(` ${'a'.repeat(300)} `);
  expect(store.isValid).toBe(true);
});

test('the directions count shows from 250 characters', () => {
  const store = filledStore();

  store.setAddressDetails('a'.repeat(249));
  expect(store.directionsCount).toBeUndefined();

  store.setAddressDetails('a'.repeat(250));
  expect(store.directionsCount).toBe('250/300');
});

test('after a booking, the directions go too', async () => {
  const store = filledStore();
  store.setAddressDetails('3rd floor');
  await store.submit();

  store.begin(draft);

  expect(store.addressDetails).toBe('');
});

test('sign-out forgets the pin', () => {
  bookingFormStore.begin(draft);
  bookingFormStore.setPin(hamra);

  signOut();

  expect(bookingFormStore.pin).toBeNull();
});

// Return visits: the customer's job with Nour, completed under 24 h ago.
const match = { requestId: 'r-0', price: '110.00', completedAt: '2026-10-18T15:30:00.000' };
const getReturnMatchMock = jest.mocked(getReturnMatch);
const CHECK_FAILED = "Couldn't check for a recent job with Nour Khalil.";

async function matchedStore(): Promise<BookingFormStore> {
  getReturnMatchMock.mockResolvedValue({ match });
  const store = filledStore();
  await store.loadReturnMatch();
  return store;
}

test('no match: no question, and the booking is sent as before', async () => {
  getReturnMatchMock.mockResolvedValue({ match: null });
  const store = filledStore();

  await store.loadReturnMatch();
  await store.submit();

  expect(getReturnMatchMock).toHaveBeenCalledWith('p-nour', 1);
  expect(store.returnQuestion).toBeNull();
  expect(createRequestMock.mock.calls[0][0]).not.toHaveProperty('isReturnVisit');
  expect(store.sentLine).toBe('Nour Khalil will reply with a quote.');
});

test('a match asks the question, and an answer is needed to send', async () => {
  const store = await matchedStore();

  expect(store.returnQuestion).toBe(
    `Is this about the Electrician job Nour Khalil finished on ${formatDayAtTime(match.completedAt)}?`,
  );
  expect(store.returnVisitError).toBeUndefined();

  await store.submit();

  expect(store.returnVisitError).toBe('Answer the question above');
  expect(createRequestMock).not.toHaveBeenCalled();
});

test('Yes says the cap and asks for a return visit; a linked 201 says so', async () => {
  createRequestMock.mockResolvedValue({ request: { ...created, returnOfRequestId: 'r-0' } });
  const store = await matchedStore();

  store.answerReturnVisit(true);
  await store.submit();

  expect(store.returnVisitHint).toBe(
    'Nour Khalil will be asked to do it for free or for less than $110.00.',
  );
  expect(createRequestMock.mock.calls[0][0]).toMatchObject({ isReturnVisit: true });
  expect(store.sentLine).toBe('Nour Khalil will reply with a quote: free or less than $110.00.');
});

test('a match on a free job says only free', async () => {
  createRequestMock.mockResolvedValue({ request: { ...created, returnOfRequestId: 'r-0' } });
  getReturnMatchMock.mockResolvedValue({ match: { ...match, price: '0.00' } });
  const store = filledStore();
  await store.loadReturnMatch();

  store.answerReturnVisit(true);
  await store.submit();

  expect(store.returnVisitHint).toBe('Nour Khalil will be asked to do it for free.');
  expect(store.sentLine).toBe('Nour Khalil will reply with a free quote.');
});

test('Yes but a 201 not linked is said, not hidden', async () => {
  const store = await matchedStore();

  store.answerReturnVisit(true);
  await store.submit();

  expect(store.sentLine).toBe(
    'Sent as a normal request: the earlier job can no longer take a return visit.',
  );
});

test('No sends a normal request', async () => {
  const store = await matchedStore();

  store.answerReturnVisit(false);
  await store.submit();

  expect(store.returnVisitHint).toBeNull();
  expect(createRequestMock.mock.calls[0][0]).not.toHaveProperty('isReturnVisit');
  expect(store.sentLine).toBe('Nour Khalil will reply with a quote.');
});

test('with no match, an answer is ignored', () => {
  const store = filledStore();

  store.answerReturnVisit(true);

  expect(store.isReturnVisit).toBeNull();
});

test('nothing is sent while the match is checked', async () => {
  const check = deferred<ReturnMatchResponse>();
  getReturnMatchMock.mockReturnValue(check.promise);
  const store = filledStore();

  const loading = store.loadReturnMatch();
  await store.submit();

  expect(store.isCheckingMatch).toBe(true);
  expect(createRequestMock).not.toHaveBeenCalled();
  check.resolve({ match: null });
  await loading;
  expect(store.isCheckingMatch).toBe(false);
});

test('a failed check says so and leaves booking open as a normal request', async () => {
  getReturnMatchMock.mockRejectedValue(new ApiError(500, 'INTERNAL', 'Boom'));
  const store = filledStore();

  await store.loadReturnMatch();
  await store.submit();

  expect(store.matchError).toBe(CHECK_FAILED);
  expect(createRequestMock.mock.calls[0][0]).not.toHaveProperty('isReturnVisit');
});

test('a malformed match is a failed check', async () => {
  getReturnMatchMock.mockResolvedValue({ match: { ...match, price: '110' } });
  const store = filledStore();

  await store.loadReturnMatch();

  expect(store.matchError).toBe(CHECK_FAILED);
  expect(store.returnMatch).toBeNull();
});

test('trying again after a failed check clears the error', async () => {
  getReturnMatchMock.mockRejectedValueOnce(new ApiError(500, 'INTERNAL', 'Boom'));
  getReturnMatchMock.mockResolvedValueOnce({ match });
  const store = filledStore();

  await store.loadReturnMatch();
  await store.loadReturnMatch();

  expect(store.matchError).toBeNull();
  expect(store.returnMatch).toEqual(match);
});

test('an older check landing late is ignored', async () => {
  const first = deferred<ReturnMatchResponse>();
  getReturnMatchMock.mockReturnValueOnce(first.promise);
  getReturnMatchMock.mockResolvedValueOnce({ match: null });
  const store = filledStore();

  const stale = store.loadReturnMatch();
  await store.loadReturnMatch();
  first.resolve({ match });
  await stale;

  expect(store.returnMatch).toBeNull();
});

test('another time keeps the answer for the same job; another trade asks again', async () => {
  const store = await matchedStore();
  store.answerReturnVisit(true);

  store.begin({ ...draft, start: '2026-10-19T16:00:00.000' });
  await store.loadReturnMatch();
  expect(store.isReturnVisit).toBe(true);

  store.begin({ ...draft, categoryId: 2, categoryName: 'Plumber' });
  expect(store.returnMatch).toBeNull();
  expect(store.isReturnVisit).toBeNull();
});

test('another job matched clears the answer', async () => {
  const store = await matchedStore();
  store.answerReturnVisit(false);
  getReturnMatchMock.mockResolvedValue({ match: { ...match, requestId: 'r-9' } });

  await store.loadReturnMatch();

  expect(store.isReturnVisit).toBeNull();
});

test('after a booking, leaving forgets the match', async () => {
  const store = await matchedStore();
  store.answerReturnVisit(false);
  await store.submit();

  store.leave();

  expect(store.returnMatch).toBeNull();
  expect(store.isReturnVisit).toBeNull();
});
