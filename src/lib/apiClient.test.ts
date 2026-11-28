import { beforeEach, expect, jest, test } from '@jest/globals';

import {
  apiRequest,
  ApiError,
  authorizedImageSource,
  setUnauthorizedHandler,
  toUserMessage,
} from './apiClient';
import { getToken, peekToken } from './secureStorage';

jest.mock('./secureStorage', () => ({ getToken: jest.fn(), peekToken: jest.fn() }));

const fetchMock = jest.fn<typeof fetch>();
const getTokenMock = jest.mocked(getToken);
const peekTokenMock = jest.mocked(peekToken);
const onUnauthorized = jest.fn();

function respond(status: number, text: string): Promise<Response> {
  const response: Pick<Response, 'ok' | 'status' | 'text'> = {
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(text),
  };
  return Promise.resolve(response as Response);
}

function errorBody(code: string, message: string): string {
  return JSON.stringify({ error: { code, message } });
}

beforeEach(() => {
  jest.useRealTimers();
  fetchMock.mockReset();
  onUnauthorized.mockReset();
  getTokenMock.mockReset().mockResolvedValue('token-123');
  globalThis.fetch = fetchMock;
  setUnauthorizedHandler(onUnauthorized);
});

test('sends JSON with the bearer token and returns the parsed body', async () => {
  fetchMock.mockReturnValue(respond(200, '{"user":{"id":"u1"}}'));

  const result = await apiRequest('/users/me', { method: 'PATCH', body: { fullName: 'A' } });

  expect(result).toEqual({ user: { id: 'u1' } });
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe('http://api.test/users/me');
  expect(init?.method).toBe('PATCH');
  expect(init?.body).toBe('{"fullName":"A"}');
  expect(init?.headers).toEqual({
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Authorization: 'Bearer token-123',
  });
});

test('parses the server error body into status, code and message', async () => {
  fetchMock.mockReturnValue(respond(409, errorBody('CONFLICT', 'Email is already registered')));

  await expect(apiRequest('/auth/register', { authenticated: false })).rejects.toMatchObject({
    status: 409,
    code: 'CONFLICT',
    message: 'Email is already registered',
  });
});

test.each([
  ['string details are kept', { requestId: 'r-1' }, { requestId: 'r-1' }],
  ['no details is null', undefined, null],
  ['a non-string value drops the details', { requestId: 7 }, null],
])('%s', async (_, details, expected) => {
  fetchMock.mockReturnValue(
    respond(
      409,
      JSON.stringify({ error: { code: 'CUSTOMER_TIME_CONFLICT', message: 'Overlaps', details } }),
    ),
  );

  await expect(apiRequest('/requests', { method: 'POST' })).rejects.toMatchObject({
    code: 'CUSTOMER_TIME_CONFLICT',
    details: expected,
  });
});

test('reports an error body that is not the server shape as INVALID_RESPONSE', async () => {
  fetchMock.mockReturnValue(respond(502, '<html>Bad Gateway</html>'));

  await expect(apiRequest('/categories', { authenticated: false })).rejects.toMatchObject({
    status: 502,
    code: 'INVALID_RESPONSE',
  });
});

test('reports a success body that is not JSON as INVALID_RESPONSE', async () => {
  fetchMock.mockReturnValue(respond(200, 'not json'));

  await expect(apiRequest('/categories', { authenticated: false })).rejects.toMatchObject({
    status: 200,
    code: 'INVALID_RESPONSE',
  });
});

test('returns undefined for an empty body', async () => {
  fetchMock.mockReturnValue(respond(204, ''));

  await expect(apiRequest<void>('/users/me', { method: 'DELETE' })).resolves.toBeUndefined();
});

test('maps a failed fetch to NETWORK_ERROR with status 0', async () => {
  fetchMock.mockRejectedValue(new TypeError('Network request failed'));

  await expect(apiRequest('/categories', { authenticated: false })).rejects.toMatchObject({
    status: 0,
    code: 'NETWORK_ERROR',
  });
});

test('aborts after 15 seconds and maps the timeout to NETWORK_ERROR', async () => {
  jest.useFakeTimers();
  fetchMock.mockImplementation(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );

  const request = apiRequest('/users/me');
  const assertion = expect(request).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  await jest.advanceTimersByTimeAsync(15_000);
  await assertion;
});

test('a per-call timeout replaces the 15-second default', async () => {
  jest.useFakeTimers();
  fetchMock.mockImplementation(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );

  const request = apiRequest('/intake-sessions', { method: 'POST', timeoutMs: 60_000 });
  const assertion = expect(request).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  await jest.advanceTimersByTimeAsync(59_999);
  expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(false);
  await jest.advanceTimersByTimeAsync(1);
  await assertion;
});

test('sends FormData as-is without setting a Content-Type', async () => {
  fetchMock.mockReturnValue(respond(201, '{}'));
  const form = new FormData();

  await apiRequest('/requests/1/photos', { method: 'POST', body: form });

  const [, init] = fetchMock.mock.calls[0];
  expect(init?.body).toBe(form);
  expect(init?.headers).not.toHaveProperty('Content-Type');
});

test('calls the unauthorized handler on a 401 from an authenticated call', async () => {
  fetchMock.mockReturnValue(respond(401, errorBody('UNAUTHORIZED', 'Invalid or expired token')));

  await expect(apiRequest('/users/me')).rejects.toMatchObject({
    status: 401,
    code: 'UNAUTHORIZED',
  });
  expect(onUnauthorized).toHaveBeenCalledTimes(1);
});

test('does not log out on a 401 from an unauthenticated call such as login', async () => {
  fetchMock.mockReturnValue(respond(401, errorBody('UNAUTHORIZED', 'Invalid email or password')));

  await expect(apiRequest('/auth/login', { authenticated: false })).rejects.toMatchObject({
    message: 'Invalid email or password',
  });
  expect(onUnauthorized).not.toHaveBeenCalled();
});

test('rejects an authenticated call with no stored token without sending it', async () => {
  getTokenMock.mockResolvedValue(null);

  await expect(apiRequest('/users/me')).rejects.toBeInstanceOf(ApiError);
  expect(fetchMock).not.toHaveBeenCalled();
  expect(onUnauthorized).toHaveBeenCalledTimes(1);
});

test('never shows the raw server text of a VALIDATION_FAILED error', () => {
  const err = new ApiError(
    400,
    'VALIDATION_FAILED',
    'email: Invalid email; phone: Invalid phone number',
  );

  expect(toUserMessage(err)).toBe(
    "Some of the details you entered aren't valid. Check them and try again.",
  );
});

test("shows the server's message for any other error code", () => {
  const err = new ApiError(409, 'CONFLICT', 'Email is already registered');

  expect(toUserMessage(err)).toBe('Email is already registered');
});

test('builds an image source for an authenticated route with the token held in memory', () => {
  peekTokenMock.mockReturnValue('token-123');

  expect(authorizedImageSource('/intake-sessions/s-1/photos/7')).toEqual({
    uri: 'http://api.test/intake-sessions/s-1/photos/7',
    headers: { Authorization: 'Bearer token-123' },
  });
});
