import { beforeEach, expect, jest, test } from '@jest/globals';

import { proposeQuote, type RequestActionResponse } from '@/api/requests';
import { ApiError } from '@/lib/apiClient';
import { authStore } from '@/stores/auth/AuthStore';

import {
  PICK_PRICING_MESSAGE,
  QUOTE_NOT_SENT_MESSAGE,
  QUOTE_TIME_HELD_MESSAGE,
  QUOTE_TIME_PASSED_MESSAGE,
  QuoteFormStore,
  quoteFormStore,
  REASON_MISSING_MESSAGE,
  REASON_TOO_LONG_MESSAGE,
  RETURN_PRICING,
  REVISION_REASON_MAX,
} from './QuoteFormStore';

jest.mock('@/api/requests', () => ({ proposeQuote: jest.fn() }));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));

const proposeQuoteMock = jest.mocked(proposeQuote);

// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

// What the server answers once it took a quote of 40 (a bare request, quote
// proposed). The store only checks that the call succeeded.
const sent: RequestActionResponse = {
  request: {
    id: 'r-1',
    customerId: 'c-1',
    providerId: 'p-1',
    categoryId: 2,
    intakeSessionId: null,
    serviceType: null,
    description: 'Water under the kitchen sink',
    addressText: 'Hamra, Bliss St',
    latitude: null,
    longitude: null,
    addressDetails: null,
    requestedStart: '2026-11-09T10:00:00.000',
    estimatedDurationMinutes: 60,
    isUrgent: false,
    status: 'pending',
    price: '40.00',
    revisedPrice: null,
    priceStatus: 'proposed',
    paidAt: null,
    createdAt: '2026-11-06T09:12:40.118',
    respondedAt: '2026-11-06T09:30:02.004',
    completedAt: null,
    rejectReason: null,
    returnOfRequestId: null,
  },
};

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function openedWith(price: string, isRevision = false, cap: string | null = null): QuoteFormStore {
  const store = new QuoteFormStore();
  store.open('r-1', isRevision, cap);
  store.setPrice(price);
  return store;
}

beforeEach(() => {
  jest.resetAllMocks();
  proposeQuoteMock.mockResolvedValue(sent);
});

// docs/decisions.md, "A form that leaves on success stays submitting": the
// screen leaves as it is, and the next open empties the field.
test('sends the price as typed, trimmed, and the next open clears the field', async () => {
  const store = openedWith(' 40.5 ');

  await expect(store.submit()).resolves.toBe(true);

  expect(proposeQuoteMock).toHaveBeenCalledWith('r-1', { price: '40.5' });
  expect(store.price).toBe(' 40.5 ');
  expect(store.isSubmitting).toBe(true);

  store.open('r-1', false, null);

  expect(store.price).toBe('');
  expect(store.priceError).toBeUndefined();
  expect(store.isSubmitting).toBe(false);
});

test("the field's problem shows only after Send, and nothing is sent", async () => {
  const store = openedWith('0');
  expect(store.priceError).toBeUndefined();

  await expect(store.submit()).resolves.toBe(false);

  expect(store.priceError).toBe('The price must be more than 0');
  expect(proposeQuoteMock).not.toHaveBeenCalled();
});

test('a job that moved on says the quote was not sent, without retrying', async () => {
  const store = openedWith('40');
  proposeQuoteMock.mockRejectedValue(
    new ApiError(409, 'INVALID_TRANSITION', "Cannot move quote from 'proposed' to 'proposed'"),
  );

  await expect(store.submit()).resolves.toBe(false);

  expect(store.error).toBe(QUOTE_NOT_SENT_MESSAGE);
  expect(store.price).toBe('40');
  expect(proposeQuoteMock).toHaveBeenCalledTimes(1);
});

test("a first quote after the customer's time says they need a new time, without retrying", async () => {
  const store = openedWith('40');
  proposeQuoteMock.mockRejectedValue(
    new ApiError(409, 'REQUESTED_START_PASSED', 'The requested start time has passed'),
  );

  await expect(store.submit()).resolves.toBe(false);

  expect(store.error).toBe(QUOTE_TIME_PASSED_MESSAGE);
  expect(proposeQuoteMock).toHaveBeenCalledTimes(1);
});

test('a first quote on a time already held says so, without retrying', async () => {
  const store = openedWith('40');
  proposeQuoteMock.mockRejectedValue(new ApiError(409, 'SLOT_HELD', 'Held by another quote'));

  await expect(store.submit()).resolves.toBe(false);

  expect(store.error).toBe(QUOTE_TIME_HELD_MESSAGE);
  expect(proposeQuoteMock).toHaveBeenCalledTimes(1);
});

test('a second tap while sending sends nothing', async () => {
  const store = openedWith('40');
  proposeQuoteMock.mockReturnValue(deferred<RequestActionResponse>().promise);

  void store.submit();
  await expect(store.submit()).resolves.toBe(false);

  expect(proposeQuoteMock).toHaveBeenCalledTimes(1);
  expect(store.isSubmitting).toBe(true);
});

test('another job starts from an empty field; the same job keeps it', () => {
  const store = openedWith('40');

  store.open('r-1', false, null);
  expect(store.price).toBe('40');

  store.open('r-2', false, null);
  expect(store.price).toBe('');
});

test('a revision sends its reason, trimmed, and the next open clears both fields', async () => {
  const store = openedWith('60', true);
  store.setReason('  The pipe behind the wall is cracked ');

  await expect(store.submit()).resolves.toBe(true);

  expect(proposeQuoteMock).toHaveBeenCalledWith('r-1', {
    price: '60',
    reason: 'The pipe behind the wall is cracked',
  });
  store.open('r-1', true, null);
  expect(store.price).toBe('');
  expect(store.reason).toBe('');
});

test('a revision without a reason, or with one over the limit, sends nothing', async () => {
  const store = openedWith('60', true);
  expect(store.reasonError).toBeUndefined();

  await expect(store.submit()).resolves.toBe(false);
  expect(store.reasonError).toBe(REASON_MISSING_MESSAGE);

  store.setReason('a'.repeat(REVISION_REASON_MAX + 1));
  await expect(store.submit()).resolves.toBe(false);
  expect(store.reasonError).toBe(REASON_TOO_LONG_MESSAGE);
  expect(proposeQuoteMock).not.toHaveBeenCalled();
});

test('a first quote never asks for or sends a reason', async () => {
  const store = openedWith('40');
  store.setReason('left over');

  await store.submit();

  expect(store.reasonError).toBeUndefined();
  expect(proposeQuoteMock).toHaveBeenCalledWith('r-1', { price: '40' });
});

test('a return visit asks Free or a lower price first, and sends nothing until chosen', async () => {
  const store = openedWith('', false, '40.00');

  await expect(store.submit()).resolves.toBe(false);

  expect(store.pricingError).toBe(PICK_PRICING_MESSAGE);
  expect(store.showsPrice).toBe(false);
  expect(proposeQuoteMock).not.toHaveBeenCalled();
});

test('Free sends 0, whatever was typed', async () => {
  const store = openedWith('25', false, '40.00');
  store.choosePricing(RETURN_PRICING.FREE);

  await expect(store.submit()).resolves.toBe(true);

  expect(proposeQuoteMock).toHaveBeenCalledWith('r-1', { price: '0' });
});

test.each([
  ['40', 'Enter less than $40.00'],
  ['40.00', 'Enter less than $40.00'],
  ['55', 'Enter less than $40.00'],
  ['0', 'The price must be more than 0'],
])('a lower price of %p says: %s', async (typed, problem) => {
  const store = openedWith(typed, false, '40.00');
  store.choosePricing(RETURN_PRICING.LOWER);

  await expect(store.submit()).resolves.toBe(false);

  expect(store.priceError).toBe(problem);
  expect(proposeQuoteMock).not.toHaveBeenCalled();
});

test('a lower price below the cap is sent, and a revision keeps its reason', async () => {
  const store = openedWith('39.99', true, '40.00');
  store.choosePricing(RETURN_PRICING.LOWER);
  store.setReason('Only the seal needs changing');

  await expect(store.submit()).resolves.toBe(true);

  expect(proposeQuoteMock).toHaveBeenCalledWith('r-1', {
    price: '39.99',
    reason: 'Only the seal needs changing',
  });
});

test('a cap of 0 is Free with no choice', async () => {
  const store = openedWith('', false, '0.00');
  store.choosePricing(RETURN_PRICING.LOWER);

  expect(store.onlyFree).toBe(true);
  expect(store.pricing).toBe(RETURN_PRICING.FREE);
  await expect(store.submit()).resolves.toBe(true);
  expect(proposeQuoteMock).toHaveBeenCalledWith('r-1', { price: '0' });
});

test("the server's cap refusal shows on the price field until it is changed", async () => {
  const store = openedWith('30', false, '40.00');
  store.choosePricing(RETURN_PRICING.LOWER);
  proposeQuoteMock.mockRejectedValue(
    new ApiError(400, 'RETURN_VISIT_PRICE', 'Too high', { cap: '25.00' }),
  );

  await expect(store.submit()).resolves.toBe(false);

  expect(store.priceError).toBe('Enter less than $25.00, or choose Free');
  expect(store.error).toBeNull();
  expect(proposeQuoteMock).toHaveBeenCalledTimes(1);
  store.setPrice('20');
  expect(store.priceError).toBeUndefined();
});

test('a normal request has no pricing choice', () => {
  const store = openedWith('40');

  expect(store.showsPrice).toBe(true);
  expect(store.pricing).toBeNull();
});

test('sign-out while sending drops the answer', async () => {
  const answer = deferred<RequestActionResponse>();
  proposeQuoteMock.mockReturnValue(answer.promise);
  quoteFormStore.open('r-1', false, null);
  quoteFormStore.setPrice('40');
  const sending = quoteFormStore.submit();

  signOut();
  answer.resolve(sent);

  await expect(sending).resolves.toBe(false);
  expect(quoteFormStore.jobId).toBeNull();
  expect(quoteFormStore.price).toBe('');
  expect(quoteFormStore.isSubmitting).toBe(false);
});
