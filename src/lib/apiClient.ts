import { getToken, peekToken } from './secureStorage';

// The only module allowed to call fetch directly; every store goes through
// this. Read as a literal property access: Expo only inlines EXPO_PUBLIC_*
// variables written exactly this way.
const configuredBaseUrl = process.env.EXPO_PUBLIC_API_URL;
if (!configuredBaseUrl) {
  throw new Error('EXPO_PUBLIC_API_URL is not set. Copy .env.example to .env and set it.');
}
const BASE_URL = configuredBaseUrl.replace(/\/+$/, '');

const REQUEST_TIMEOUT_MS = 15_000;
const NETWORK_MESSAGE = 'Could not reach the server. Check your connection and try again.';
const GENERIC_MESSAGE = 'Something went wrong. Please try again.';
export const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please log in again.';

// Codes created on the client. Every other code comes from the server's
// { error: { code, message } } body.
export const CLIENT_ERROR_CODE = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
} as const;

// fixify-server src/constants/errors.ts ErrorDetails: extra string fields on a
// refusal the client acts on, e.g. CUSTOMER_TIME_CONFLICT's requestId.
export type ErrorDetails = Readonly<Record<string, string>>;

export class ApiError extends Error {
  status: number;
  code: string;
  details: ErrorDetails | null;

  constructor(status: number, code: string, message: string, details: ErrorDetails | null = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  // Defaults to true so a protected call can't silently go out without a
  // token; public endpoints opt out explicitly.
  authenticated?: boolean;
  // For calls that legitimately take longer, such as photo uploads.
  timeoutMs?: number;
}

let onUnauthorized: (() => void) | null = null;

// Registered by the auth store. Kept as a callback so this module never
// imports a store.
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

// Every 401 on an authenticated call means the session is gone — expired,
// invalid, or the account was deleted — so the client logs out.
function rejectUnauthorized(message: string): never {
  onUnauthorized?.();
  throw new ApiError(401, 'UNAUTHORIZED', message);
}

function isServerErrorBody(data: unknown): data is { error: { code: string; message: string } } {
  if (typeof data !== 'object' || data === null || !('error' in data)) return false;
  const { error } = data;
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string' &&
    'message' in error &&
    typeof error.message === 'string'
  );
}

// The body's details, kept only when every value is a string; anything else
// is dropped rather than trusted.
function errorDetails(error: object): ErrorDetails | null {
  if (!('details' in error)) return null;
  const { details } = error;
  if (typeof details !== 'object' || details === null) return null;
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(details)) {
    if (typeof value !== 'string') return null;
    result[key] = value;
  }
  return result;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const authenticated = options.authenticated ?? true;
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = { Accept: 'application/json' };

  // FormData sets its own multipart Content-Type, boundary included.
  if (options.body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  if (authenticated) {
    const token = await getToken();
    if (!token) {
      rejectUnauthorized(SESSION_EXPIRED_MESSAGE);
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let body: BodyInit | undefined;
  if (isFormData) {
    body = options.body as FormData;
  } else if (options.body !== undefined) {
    body = JSON.stringify(options.body);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? REQUEST_TIMEOUT_MS);

  let response: Response;
  let text: string;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body,
      signal: controller.signal,
    });
    text = await response.text();
  } catch {
    throw new ApiError(0, CLIENT_ERROR_CODE.NETWORK_ERROR, NETWORK_MESSAGE);
  } finally {
    clearTimeout(timeout);
  }

  let data: unknown;
  let parsed = true;
  if (text !== '') {
    try {
      data = JSON.parse(text);
    } catch {
      parsed = false;
    }
  }

  if (!response.ok) {
    const serverError = isServerErrorBody(data) ? data.error : null;
    if (response.status === 401 && authenticated) {
      rejectUnauthorized(SESSION_EXPIRED_MESSAGE);
    }
    if (!serverError) {
      throw new ApiError(response.status, CLIENT_ERROR_CODE.INVALID_RESPONSE, GENERIC_MESSAGE);
    }
    throw new ApiError(
      response.status,
      serverError.code,
      serverError.message,
      errorDetails(serverError),
    );
  }

  if (!parsed) {
    throw new ApiError(response.status, CLIENT_ERROR_CODE.INVALID_RESPONSE, GENERIC_MESSAGE);
  }

  return data as T;
}

// An image on an authenticated route (e.g. an intake photo), as an image
// source with the bearer token. Built during render, so the token comes from
// secureStorage's in-memory copy; without one the image loads as a 401 and
// stays blank.
export function authorizedImageSource(path: string): {
  uri: string;
  headers: Record<string, string>;
} {
  const token = peekToken();
  return {
    uri: `${BASE_URL}${path}`,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  };
}

// fixify-server src/constants/errors.ts ValidationError. Its message names fields and
// schema rules, so it is for developers and never reaches the screen.
export const VALIDATION_FAILED_CODE = 'VALIDATION_FAILED';
const VALIDATION_MESSAGE =
  "Some of the details you entered aren't valid. Check them and try again.";

// The one place an error becomes user-facing text.
export function toUserMessage(err: unknown): string {
  if (!(err instanceof ApiError)) return GENERIC_MESSAGE;
  return err.code === VALIDATION_FAILED_CODE ? VALIDATION_MESSAGE : err.message;
}
