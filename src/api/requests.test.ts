import { beforeEach, expect, jest, test } from '@jest/globals';

import { apiRequest } from '@/lib/apiClient';

import {
  acceptQuote,
  addRequestPhotos,
  cancelRequest,
  completeRequest,
  createRequest,
  createReview,
  saveRequestItems,
  declineQuote,
  getIssueCard,
  getRequest,
  getRequestTimeline,
  getReturnMatch,
  listRequestPhotos,
  listRequests,
  markRequestPaid,
  proposeQuote,
  rejectRequest,
  startRequest,
} from './requests';

jest.mock('@/lib/apiClient', () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

beforeEach(() => {
  jest.resetAllMocks();
});

test('createRequest posts the booking as it is', async () => {
  const body = {
    providerId: '31d0c1ab-a655-4ee2-a2a5-ba79420f64cb',
    categoryId: 1,
    description: 'Kitchen socket sparks',
    addressText: 'Hamra, Bliss St',
    requestedStart: '2026-10-19T14:00:00.000',
    estimatedDurationMinutes: 60,
    isUrgent: false,
  };

  await createRequest(body);

  expect(apiRequestMock).toHaveBeenCalledWith('/requests', { method: 'POST', body });
});

const REQUEST_ID = '5f1d7c1e-2b9a-4c47-9a51-0d4c2e7b8f10';

test('listRequests asks for one side by role', async () => {
  await listRequests('customer');
  await listRequests('provider');

  expect(apiRequestMock).toHaveBeenNthCalledWith(1, '/requests?role=customer');
  expect(apiRequestMock).toHaveBeenNthCalledWith(2, '/requests?role=provider');
});

test('getRequest reads one request', async () => {
  await getRequest(REQUEST_ID);

  expect(apiRequestMock).toHaveBeenCalledWith(`/requests/${REQUEST_ID}`);
});

test('getReturnMatch asks by provider and trade', async () => {
  await getReturnMatch('31d0c1ab a/b', 4);

  expect(apiRequestMock).toHaveBeenCalledWith(
    '/requests/return-match?providerId=31d0c1ab%20a%2Fb&categoryId=4',
  );
});

test("getRequestTimeline reads one request's events", async () => {
  await getRequestTimeline(REQUEST_ID);

  expect(apiRequestMock).toHaveBeenCalledWith(`/requests/${REQUEST_ID}/timeline`);
});

test('the quote actions post with no body, cancel with its reason', async () => {
  await acceptQuote(REQUEST_ID);
  await declineQuote(REQUEST_ID);
  await cancelRequest(REQUEST_ID, { reason: 'other', note: 'Water is off' });

  expect(apiRequestMock.mock.calls).toEqual([
    [`/requests/${REQUEST_ID}/quote/accept`, { method: 'POST' }],
    [`/requests/${REQUEST_ID}/quote/decline`, { method: 'POST' }],
    [
      `/requests/${REQUEST_ID}/cancel`,
      { method: 'POST', body: { reason: 'other', note: 'Water is off' } },
    ],
  ]);
});

test("the provider reads a request's issue card and can reject it", async () => {
  await getIssueCard(REQUEST_ID);
  await rejectRequest(REQUEST_ID);

  expect(apiRequestMock.mock.calls).toEqual([
    [`/requests/${REQUEST_ID}/issue-card`],
    [`/requests/${REQUEST_ID}/reject`, { method: 'POST' }],
  ]);
});

test('rejectRequest sends a return visit reason and note as the body', async () => {
  await rejectRequest(REQUEST_ID, { reason: 'other', note: 'Out of the country' });

  expect(apiRequestMock).toHaveBeenCalledWith(`/requests/${REQUEST_ID}/reject`, {
    method: 'POST',
    body: { reason: 'other', note: 'Out of the country' },
  });
});

test('saveRequestItems puts the whole list', async () => {
  const body = {
    items: [{ name: 'Hose clamp', quantity: 1, unit: null, estimatedUnitPrice: null }],
  };

  await saveRequestItems(REQUEST_ID, body);

  expect(apiRequestMock).toHaveBeenCalledWith(`/requests/${REQUEST_ID}/items`, {
    method: 'PUT',
    body,
  });
});

test('proposeQuote posts the price as the provider typed it', async () => {
  await proposeQuote(REQUEST_ID, { price: '40.5' });

  expect(apiRequestMock).toHaveBeenCalledWith(`/requests/${REQUEST_ID}/quote`, {
    method: 'POST',
    body: { price: '40.5' },
  });
});

test('a revised quote posts its reason with the price', async () => {
  await proposeQuote(REQUEST_ID, { price: '60', reason: 'The pipe behind the wall is cracked' });

  expect(apiRequestMock).toHaveBeenCalledWith(`/requests/${REQUEST_ID}/quote`, {
    method: 'POST',
    body: { price: '60', reason: 'The pipe behind the wall is cracked' },
  });
});

test('start, complete and mark paid post with no body', async () => {
  await startRequest(REQUEST_ID);
  await completeRequest(REQUEST_ID);
  await markRequestPaid(REQUEST_ID);

  expect(apiRequestMock.mock.calls).toEqual([
    [`/requests/${REQUEST_ID}/start`, { method: 'POST' }],
    [`/requests/${REQUEST_ID}/complete`, { method: 'POST' }],
    [`/requests/${REQUEST_ID}/mark-paid`, { method: 'POST' }],
  ]);
});

test('createReview posts the rating and the comment', async () => {
  await createReview(REQUEST_ID, { rating: 4, comment: null });

  expect(apiRequestMock).toHaveBeenCalledWith(`/requests/${REQUEST_ID}/review`, {
    method: 'POST',
    body: { rating: 4, comment: null },
  });
});

test('addRequestPhotos sends the kind and each photo as multipart, with the upload timeout', async () => {
  const append = jest.spyOn(FormData.prototype, 'append');

  await addRequestPhotos(REQUEST_ID, 'before', ['file:///a.jpg', 'file:///b.jpg']);

  const [path, options] = apiRequestMock.mock.calls[0];
  expect(path).toBe(`/requests/${REQUEST_ID}/photos`);
  expect(options).toMatchObject({ method: 'POST', timeoutMs: 60_000 });
  expect(options?.body).toBeInstanceOf(FormData);
  expect(append.mock.calls).toEqual([
    ['kind', 'before'],
    ['photos', { uri: 'file:///a.jpg', name: 'photo-1.jpg', type: 'image/jpeg' }],
    ['photos', { uri: 'file:///b.jpg', name: 'photo-2.jpg', type: 'image/jpeg' }],
  ]);
  append.mockRestore();
});

test("listRequestPhotos reads the job's photos", async () => {
  await listRequestPhotos(REQUEST_ID);

  expect(apiRequestMock).toHaveBeenCalledWith(`/requests/${REQUEST_ID}/photos`);
});
