import { beforeEach, expect, jest, test } from '@jest/globals';

import type { IntakeDiagnosis, IntakeMessage } from '@/api/intake';
import {
  acceptVisitTime,
  cancelRequest,
  completeRequest,
  getIssueCard,
  getRequest,
  markRequestPaid,
  rejectRequest,
  startRequest,
  type IssueCard,
  type IssueCardResponse,
  type RequestActionResponse,
  type RequestDetails,
  type RequestDetailsResponse,
  type RequestVisit,
  type ServiceRequest,
} from '@/api/requests';
import { PICK_REASON_MESSAGE } from '@/helpers/ReasonForm';
import { ApiError } from '@/lib/apiClient';
import { CANCEL_WINDOW_CLOSED_MESSAGE } from '@/lib/cancelWindow';
import { addVisitToCalendar } from '@/lib/calendar';
import { formatDate, formatDay, formatTime } from '@/lib/dateTime';
import { DETAIL_STATE } from '@/lib/detailState';
import { bookedWindow, MISSED_VISIT, RUNNING_LATE } from '@/lib/jobStatus';
import { openUrl } from '@/lib/links';
import { openDialer } from '@/lib/phone';
import type { PriceStatus, RequestStatus, VisitStatus } from '@/lib/enums';
import { authStore } from '@/stores/auth/AuthStore';
import { jobTimelineStore } from '@/stores/jobs/JobTimelineStore';

import { JOB_CHANGED_MESSAGE, TIME_TAKEN_MESSAGE } from '@/stores/jobs/JobStore';
import {
  DIRECTIONS_ERROR_MESSAGE,
  ProviderJobStore,
  providerJobStore,
  REQUEST_NOT_FOUND_MESSAGE,
} from './ProviderJobStore';

jest.mock('@/api/requests', () => ({
  acceptVisitTime: jest.fn(),
  declineVisitTime: jest.fn(),
  withdrawVisitTime: jest.fn(),
  cancelRequest: jest.fn(),
  getRequest: jest.fn(),
  getIssueCard: jest.fn(),
  rejectRequest: jest.fn(),
  startRequest: jest.fn(),
  completeRequest: jest.fn(),
  markRequestPaid: jest.fn(),
  // Plain logic over the error, kept real.
  conflictingRequestId:
    jest.requireActual<typeof import('@/api/requests')>('@/api/requests').conflictingRequestId,
}));
jest.mock('@/lib/links', () => ({ openUrl: jest.fn() }));
jest.mock('@/lib/phone', () => ({ openDialer: jest.fn() }));
jest.mock('@/lib/calendar', () => ({
  addVisitToCalendar: jest.fn(),
  CALENDAR_ERROR_MESSAGE: "Couldn't open your calendar.",
}));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));
jest.mock('@/lib/audio', () => ({ openClip: jest.fn() }));
jest.mock('@/stores/jobs/JobTimelineStore', () => ({
  jobTimelineStore: { reloadFor: jest.fn(), jobId: null, entries: [] },
}));

const acceptVisitTimeMock = jest.mocked(acceptVisitTime);
const cancelRequestMock = jest.mocked(cancelRequest);
const getRequestMock = jest.mocked(getRequest);
const getIssueCardMock = jest.mocked(getIssueCard);
const rejectRequestMock = jest.mocked(rejectRequest);
const startRequestMock = jest.mocked(startRequest);
const completeRequestMock = jest.mocked(completeRequest);
const markRequestPaidMock = jest.mocked(markRequestPaid);
const addVisitToCalendarMock = jest.mocked(addVisitToCalendar);
const openUrlMock = jest.mocked(openUrl);
const openDialerMock = jest.mocked(openDialer);

// Captured before beforeEach resets the mocks. JobsStore and JobStore are
// imported first and register their own resets, so this store's is the last.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

const bareRequest: ServiceRequest = {
  id: 'r-1',
  customerId: 'c-1',
  providerId: 'p-1',
  categoryId: 1,
  intakeSessionId: 's-1',
  serviceType: 'repair',
  description: 'Water under the kitchen sink',
  addressText: 'Hamra, Bliss St',
  latitude: null,
  longitude: null,
  addressDetails: null,
  requestedStart: '2026-11-09T10:00:00.000',
  estimatedDurationMinutes: 60,
  isUrgent: false,
  status: 'pending',
  price: null,
  revisedPrice: null,
  priceStatus: 'none',
  paidAt: null,
  createdAt: '2026-11-06T09:12:40.118',
  respondedAt: null,
  completedAt: null,
  rejectReason: null,
  returnOfRequestId: null,
};

const job: RequestDetails = {
  ...bareRequest,
  categoryName: 'Plumber',
  otherPartyName: 'Rana Khoury',
  otherPartyPhone: '+961 70 123 456',
  visits: [],
  hasReview: false,
  revisionReason: null,
  items: [],
  cancelWindow: null,
  returnOf: null,
};

function visit(status: VisitStatus): RequestVisit {
  return {
    id: `v-${status}`,
    status,
    scheduledStart: '2026-11-09T10:00:00.000',
    scheduledEnd: '2026-11-09T11:00:00.000',
    actualStart: null,
    proposedStart: null,
    proposedBy: null,
  };
}

const diagnosis: IntakeDiagnosis = {
  observations: ['Water drips from the trap.'],
  title: 'Leaking sink trap',
  confidence: 'medium',
  missingInfo: null,
  category: 'Plumber',
  categoryId: 1,
  serviceType: 'repair',
  durationMinutes: 60,
  explanation: 'The trap joint is loose.',
  isUrgent: false,
  safetyNote: null,
  suggestedParts: [],
};

const customerMessage: IntakeMessage = {
  id: 1,
  sender: 'customer',
  body: 'Water under the sink',
  createdAt: '2026-11-06T09:00:00.000',
  photos: [{ id: 7, url: '/intake-sessions/s-1/photos/7' }],
};
const aiMessage: IntakeMessage = {
  id: 2,
  sender: 'ai',
  body: 'The trap joint is loose.',
  createdAt: '2026-11-06T09:00:20.000',
  photos: [],
};

function brief(overrides: Partial<IssueCard> = {}): IssueCard {
  return {
    request: bareRequest,
    aiStatus: 'done',
    diagnosis,
    isLate: false,
    messages: [customerMessage, aiMessage],
    items: [
      {
        id: 'i-1',
        name: 'Trap washer',
        quantity: 1,
        unit: null,
        estimatedUnitPrice: '2.50',
        source: 'ai',
      },
    ],
    ...overrides,
  };
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  jest.resetAllMocks();
  getRequestMock.mockResolvedValue({ request: job });
  getIssueCardMock.mockResolvedValue({ issueCard: brief() });
});

test('open loads the job and its brief together', async () => {
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(getRequestMock).toHaveBeenCalledWith('r-1');
  expect(getIssueCardMock).toHaveBeenCalledWith('r-1');
  expect(store.job).toEqual(job);
  expect(store.brief).toEqual(brief());
  expect(store.isLoading).toBe(false);
  expect(store.error).toBeNull();
});

test('isOpen is true only for the job the store holds', async () => {
  const store = new ProviderJobStore();
  expect(store.isOpen(null)).toBe(false);
  expect(store.isOpen('r-1')).toBe(false);

  await store.open('r-1');

  expect(store.isOpen('r-1')).toBe(true);
  expect(store.isOpen('r-2')).toBe(false);
  expect(store.isOpen(null)).toBe(false);
});

test('jobFor and viewState follow the job the store holds', async () => {
  const store = new ProviderJobStore();
  expect(store.viewState(null)).toBe(DETAIL_STATE.MISSING);
  expect(store.viewState('r-1')).toBe(DETAIL_STATE.LOADING);

  await store.open('r-1');

  expect(store.jobFor('r-1')).toBe(store.job);
  expect(store.viewState('r-1')).toBe(DETAIL_STATE.READY);
  expect(store.jobFor('r-2')).toBeNull();
  expect(store.viewState('r-2')).toBe(DETAIL_STATE.LOADING);
});

test('a failed load with no job is an error only for its own id', async () => {
  getRequestMock.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  const store = new ProviderJobStore();

  await store.open('r-9');

  expect(store.viewState('r-9')).toBe(DETAIL_STATE.ERROR);
  expect(store.viewState('r-1')).toBe(DETAIL_STATE.LOADING);
});

function busyFlags(store: ProviderJobStore): boolean[] {
  return [
    store.isBusy,
    store.isRejecting,
    store.isCancelling,
    store.isStarting,
    store.isCompleting,
    store.isMarkingPaid,
  ];
}

test.each([
  ['reject', 1, () => rejectRequestMock, (s: ProviderJobStore) => s.reject()],
  [
    'cancel',
    2,
    () => cancelRequestMock,
    (s: ProviderJobStore) => {
      s.cancelChoice.form.select('cannot_make_it');
      return s.cancel();
    },
  ],
  ['start', 3, () => startRequestMock, (s: ProviderJobStore) => s.start()],
  ['complete', 4, () => completeRequestMock, (s: ProviderJobStore) => s.complete()],
  ['markPaid', 5, () => markRequestPaidMock, (s: ProviderJobStore) => s.markPaid()],
])('while %s is in flight, only its flag and isBusy are set', async (_name, flag, mock, run) => {
  const store = new ProviderJobStore();
  await store.open('r-1');
  expect(busyFlags(store)).toEqual([false, false, false, false, false, false]);

  mock().mockReturnValue(deferred<RequestActionResponse>().promise);
  void run(store);

  const expected = [true, false, false, false, false, false];
  expected[flag] = true;
  expect(busyFlags(store)).toEqual(expected);
});

test('the busy flags clear once the action is answered', async () => {
  const store = new ProviderJobStore();
  await store.open('r-1');
  startRequestMock.mockRejectedValue(new ApiError(409, 'CONFLICT', 'Job changed'));

  await store.start();

  expect(busyFlags(store)).toEqual([false, false, false, false, false, false]);
});

test.each<[string, Date, string | null]>([
  // The visit is 9 Nov 10:00 in Beirut (08:00 UTC).
  ['more than a day early: the server says why', new Date(Date.UTC(2026, 10, 8, 7, 59)), null],
  [
    'within a day: the screen was stale',
    new Date(Date.UTC(2026, 10, 8, 8, 0)),
    JOB_CHANGED_MESSAGE,
  ],
])('a start refused with CONFLICT, %s', async (_name, now, expected) => {
  getRequestMock.mockResolvedValue({
    request: { ...job, status: 'scheduled', priceStatus: 'accepted', visits: [visit('scheduled')] },
  });
  const store = new ProviderJobStore();
  await store.open('r-1');
  const message =
    'This visit is booked for Monday 9 November; propose a new time to start earlier.';
  startRequestMock.mockRejectedValue(new ApiError(409, 'CONFLICT', message));

  await store.start(now);

  expect(store.actionError).toBe(expected ?? message);
  expect(startRequestMock).toHaveBeenCalledTimes(1);
});

test('askedFor is the requested start until a visit is booked', async () => {
  const store = new ProviderJobStore();
  expect(store.askedFor).toBeNull();

  await store.open('r-1');
  expect(store.askedFor).toBe('2026-11-09T10:00:00.000');

  getRequestMock.mockResolvedValue({
    request: { ...job, status: 'scheduled', visits: [visit('scheduled')] },
  });
  await store.refresh();
  expect(store.askedFor).toBeNull();
});

test('if either half fails, neither is shown', async () => {
  getIssueCardMock.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.job).toBeNull();
  expect(store.brief).toBeNull();
  expect(store.error).toBe('Could not reach');
});

test.each([
  [404, 'NOT_FOUND'],
  [403, 'FORBIDDEN'],
])('a %s says the request could not be found', async (status, code) => {
  getRequestMock.mockRejectedValue(new ApiError(status, code, 'nope'));
  const store = new ProviderJobStore();

  await store.open('r-9');

  expect(store.error).toBe(REQUEST_NOT_FOUND_MESSAGE);
});

test('an older response never overwrites a newer one', async () => {
  const store = new ProviderJobStore();
  const first = deferred<RequestDetailsResponse>();
  getRequestMock.mockReturnValueOnce(first.promise);
  const older = store.open('r-1');
  const booked = { ...job, status: 'scheduled' as const, priceStatus: 'accepted' as const };
  getRequestMock.mockResolvedValueOnce({ request: booked });

  await store.refresh();
  first.resolve({ request: job });
  await older;

  expect(store.job).toEqual(booked);
  expect(store.isLoading).toBe(false);
});

test.each<[string, Partial<IssueCard>]>([
  ['an unknown AI status', { aiStatus: 'thinking' as IssueCard['aiStatus'] }],
  [
    'an unknown confidence',
    { diagnosis: { ...diagnosis, confidence: 'sure' as IntakeDiagnosis['confidence'] } },
  ],
  [
    'a diagnosis without observations (a server before prompt v5)',
    { diagnosis: { ...diagnosis, observations: undefined as unknown as string[] } },
  ],
  [
    'an unknown message sender',
    { messages: [{ ...customerMessage, sender: 'bot' as IntakeMessage['sender'] }] },
  ],
  [
    'a message time with an offset',
    { messages: [{ ...customerMessage, createdAt: '2026-11-06T09:00Z' }] },
  ],
  [
    'an unknown part source',
    {
      items: [
        {
          id: 'i-1',
          name: 'Washer',
          quantity: 1,
          unit: null,
          estimatedUnitPrice: null,
          source: 'guess' as 'ai',
        },
      ],
    },
  ],
])('%s in the brief is an error, never rendered', async (_, overrides) => {
  getIssueCardMock.mockResolvedValue({ issueCard: brief(overrides) });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.error).toBe(GENERIC_MESSAGE);
  expect(store.brief).toBeNull();
});

test('a booking from search has no session, and that is well formed', async () => {
  const fromSearch = brief({ aiStatus: null, diagnosis: null, messages: [], items: [] });
  getIssueCardMock.mockResolvedValue({ issueCard: fromSearch });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.error).toBeNull();
  expect(store.diagnosis).toBeNull();
  expect(store.customerMessages).toEqual([]);
});

test("the customer's messages leave out the AI's", async () => {
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.customerMessages).toEqual([customerMessage]);
  expect(store.diagnosis).toEqual(diagnosis);
});

test("what the AI noticed points into the customer's photos", async () => {
  const box: [number, number, number, number] = [100, 200, 600, 700];
  getIssueCardMock.mockResolvedValue({
    issueCard: brief({ diagnosis: { ...diagnosis, observationPhotos: [{ photoId: 7, box }] } }),
  });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.observations).toEqual([
    { text: diagnosis.observations[0], spot: { photo: customerMessage.photos[0], box } },
  ]);
});

test('a diagnosis that came after booking is marked late', async () => {
  getIssueCardMock.mockResolvedValue({ issueCard: brief({ isLate: true }) });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.isLateDiagnosis).toBe(true);
});

const returnOf = { requestId: 'r-0', price: '40.00', completedAt: '2026-11-08T16:30:00.000' };
const returnVisit: RequestDetails = { ...job, returnOfRequestId: 'r-0', returnOf };

test('a return visit links to the job it is for and asks for a quote under its price', async () => {
  getRequestMock.mockResolvedValue({ request: returnVisit });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.isReturnVisit).toBe(true);
  expect(store.returnVisitRow).toEqual({
    requestId: 'r-0',
    title: `Return visit for Rana Khoury's Plumber job of ${formatDay(returnOf.completedAt)}`,
    supporting: 'Original price $40.00',
  });
  expect(store.nextStep(new Date(2026, 10, 9, 8, 0))).toBe(
    "Rana Khoury asks you to come back: the earlier job wasn't right. Quote it free or below $40.00.",
  );
});

test('a return visit for a free job can only be free', async () => {
  getRequestMock.mockResolvedValue({
    request: { ...returnVisit, returnOf: { ...returnOf, price: '0.00' } },
  });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.nextStep(new Date(2026, 10, 9, 8, 0))).toBe(
    "Rana Khoury asks you to come back: the earlier job wasn't right. It was free, so this one is too.",
  );
});

test('a completed free job has no Mark as paid and nothing to collect', async () => {
  getRequestMock.mockResolvedValue({
    request: {
      ...returnVisit,
      status: 'completed',
      price: '0.00',
      priceStatus: 'accepted',
      completedAt: '2026-11-09T11:00:00.000',
    },
  });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.isFreeJob).toBe(true);
  expect(store.canMarkPaid).toBe(false);
  expect(store.hasFooterAction()).toBe(false);
  expect(store.record?.paidAt).toBeNull();
  expect(store.nextStep()).toBe("Job done. It was free, so there's nothing to collect.");
});

test('a free quote waiting on the customer is worded as free', async () => {
  getRequestMock.mockResolvedValue({
    request: { ...returnVisit, price: '0.00', priceStatus: 'proposed' },
  });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.nextStep(new Date(2026, 10, 9, 8, 0))).toBe(
    'Waiting for Rana Khoury to accept your free quote.',
  );
});

test('a normal request is no return visit', async () => {
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.isReturnVisit).toBe(false);
  expect(store.returnVisitRow).toBeNull();
});

test('a malformed original price is a load error', async () => {
  getRequestMock.mockResolvedValue({
    request: { ...returnVisit, returnOf: { ...returnOf, price: '40' } },
  });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.job).toBeNull();
  expect(store.error).toBe(GENERIC_MESSAGE);
});

test('declining a return visit with no reason sends nothing and asks for one', async () => {
  getRequestMock.mockResolvedValue({ request: returnVisit });
  const store = new ProviderJobStore();
  await store.open('r-1');
  store.openDecline();

  expect(await store.reject()).toBe(false);

  expect(rejectRequestMock).not.toHaveBeenCalled();
  expect(store.declineForm.reasonError).toBe(PICK_REASON_MESSAGE);
});

test('declining a return visit sends the reason and note, and stays submitting', async () => {
  getRequestMock.mockResolvedValue({ request: returnVisit });
  rejectRequestMock.mockResolvedValue({ request: { ...bareRequest, status: 'rejected' } });
  const store = new ProviderJobStore();
  await store.open('r-1');
  store.openDecline();
  store.declineForm.select('other');
  store.declineForm.setNote('  Away until next week ');

  expect(await store.reject()).toBe(true);

  expect(rejectRequestMock).toHaveBeenCalledWith('r-1', {
    reason: 'other',
    note: 'Away until next week',
  });
  expect(store.declineSubmit.isSubmitting).toBe(true);
  expect(store.declineError).toBeNull();
});

test('a refused decline is shown on the Decline screen and the job refetched', async () => {
  getRequestMock.mockResolvedValue({ request: returnVisit });
  rejectRequestMock.mockRejectedValue(
    new ApiError(409, 'INVALID_TRANSITION', "Cannot move from 'cancelled' to 'rejected'"),
  );
  const store = new ProviderJobStore();
  await store.open('r-1');
  store.openDecline();
  store.declineForm.select('cannot_come');

  expect(await store.reject()).toBe(false);

  expect(rejectRequestMock).toHaveBeenCalledTimes(1);
  expect(getRequestMock).toHaveBeenCalledTimes(2);
  expect(store.declineError).toBe(JOB_CHANGED_MESSAGE);
  expect(store.declineSubmit.isSubmitting).toBe(false);
});

test('opening the Decline screen again starts with no reason', async () => {
  getRequestMock.mockResolvedValue({ request: returnVisit });
  const store = new ProviderJobStore();
  await store.open('r-1');
  store.declineForm.select('cannot_come');

  store.openDecline();

  expect(store.declineForm.reason).toBeNull();
});

test.each<[RequestStatus, boolean]>([
  ['pending', true],
  ['scheduled', false],
  ['rejected', false],
])('a %s request can be declined: %s', async (status, expected) => {
  getRequestMock.mockResolvedValue({ request: { ...job, status } });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.canReject).toBe(expected);
});

test('reject shows what the refetch returns', async () => {
  const store = new ProviderJobStore();
  await store.open('r-1');
  rejectRequestMock.mockResolvedValue({ request: { ...bareRequest, status: 'rejected' } });
  const rejected = { ...job, status: 'rejected' as const };
  getRequestMock.mockResolvedValueOnce({ request: rejected });

  await store.reject();

  expect(rejectRequestMock).toHaveBeenCalledWith('r-1');
  expect(getRequestMock).toHaveBeenCalledTimes(2);
  expect(getIssueCardMock).toHaveBeenCalledTimes(2);
  expect(store.job).toEqual(rejected);
  expect(store.actionInFlight).toBeNull();
  expect(store.actionError).toBeNull();
});

test('a stale reject says the job changed and shows the latest, without retrying', async () => {
  const store = new ProviderJobStore();
  await store.open('r-1');
  rejectRequestMock.mockRejectedValue(
    new ApiError(409, 'INVALID_TRANSITION', "Cannot move from 'cancelled' to 'rejected'"),
  );
  const cancelled = { ...job, status: 'cancelled' as const };
  getRequestMock.mockResolvedValueOnce({ request: cancelled });

  await store.reject();

  expect(store.actionError).toBe(JOB_CHANGED_MESSAGE);
  expect(store.job).toEqual(cancelled);
  expect(rejectRequestMock).toHaveBeenCalledTimes(1);
  // No next step on a cancelled job, but the error keeps the footer.
  expect(store.hasFooterAction()).toBe(true);
});

test.each<[RequestStatus, boolean]>([
  ['pending', false],
  ['scheduled', true],
  ['in_progress', true],
  ['completed', false],
  ['rejected', false],
  ['cancelled', false],
])('a %s job can be cancelled by the provider: %s', async (status, expected) => {
  getRequestMock.mockResolvedValue({ request: { ...job, status } });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.canCancel).toBe(expected);
});

test('cancel shows what the refetch returns', async () => {
  getRequestMock.mockResolvedValue({ request: { ...job, status: 'scheduled' } });
  const store = new ProviderJobStore();
  await store.open('r-1');
  cancelRequestMock.mockResolvedValue({ request: { ...bareRequest, status: 'cancelled' } });
  const cancelled = { ...job, status: 'cancelled' as const };
  getRequestMock.mockResolvedValueOnce({ request: cancelled });

  store.cancelChoice.form.select('cannot_make_it');
  await store.cancel();

  expect(cancelRequestMock).toHaveBeenCalledWith('r-1', { reason: 'cannot_make_it' });
  expect(store.job).toEqual(cancelled);
  expect(store.actionInFlight).toBeNull();
  expect(store.actionError).toBeNull();
});

test('a stale cancel says the job changed and shows the latest, without retrying', async () => {
  getRequestMock.mockResolvedValue({ request: { ...job, status: 'scheduled' } });
  const store = new ProviderJobStore();
  await store.open('r-1');
  cancelRequestMock.mockRejectedValue(
    new ApiError(409, 'INVALID_TRANSITION', "Cannot move from 'completed' to 'cancelled'"),
  );
  const completed = { ...job, status: 'completed' as const };
  getRequestMock.mockResolvedValueOnce({ request: completed });

  store.cancelChoice.form.select('cannot_make_it');
  await store.cancel();

  expect(store.actionError).toBe(JOB_CHANGED_MESSAGE);
  expect(store.job).toEqual(completed);
  expect(cancelRequestMock).toHaveBeenCalledTimes(1);
});

test('inside the window the provider may give only Other, and a refusal there says so', async () => {
  const booked = {
    ...job,
    status: 'scheduled' as const,
    visits: [visit('scheduled')],
    cancelWindow: { closesAt: '2026-11-09T07:00:00.000', reopensAt: '2026-11-09T11:00:00.000' },
  };
  getRequestMock.mockResolvedValue({ request: booked });
  const store = new ProviderJobStore();
  await store.open('r-1');
  // 9 Nov 08:00 in Beirut: inside the window.
  const inside = new Date(Date.UTC(2026, 10, 9, 6, 0));
  expect(store.cancelChoice.reasons(inside)).toEqual(['other']);
  expect(store.canProposeTimeNow(inside)).toBe(false);
  cancelRequestMock.mockRejectedValue(new ApiError(409, 'CANCEL_WINDOW_CLOSED', 'Too close'));
  store.cancelChoice.form.select('cannot_make_it');

  await store.cancel();

  expect(store.actionError).toBe(CANCEL_WINDOW_CLOSED_MESSAGE);
  expect(cancelRequestMock).toHaveBeenCalledTimes(1);
});

test('a second tap while declining sends nothing', async () => {
  const store = new ProviderJobStore();
  await store.open('r-1');
  rejectRequestMock.mockReturnValue(deferred<RequestActionResponse>().promise);

  void store.reject();
  await store.reject();

  expect(rejectRequestMock).toHaveBeenCalledTimes(1);
  expect(store.actionInFlight).toBe('reject');
});

test.each<[RequestStatus, PriceStatus, boolean, string]>([
  ['pending', 'none', true, 'Send a quote'],
  ['pending', 'declined', true, 'Send a new quote'],
  ['pending', 'proposed', false, 'Send a quote'],
  ['scheduled', 'accepted', false, 'Send a quote'],
  ['in_progress', 'accepted', false, 'Send a quote'],
  ['cancelled', 'none', false, 'Send a quote'],
])('%s with a %s quote: can quote %s, button %p', async (status, priceStatus, can, label) => {
  getRequestMock.mockResolvedValue({ request: { ...job, status, priceStatus } });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.canQuote(EARLY)).toBe(can);
  expect(store.quoteButtonLabel).toBe(label);
});

// The server refuses a quote once the requested start has passed
// (REQUESTED_START_PASSED); a job with no requested time can still be quoted.
test.each<[string, Partial<RequestDetails>, boolean]>([
  ['its time passed', {}, false],
  ['a declined quote, its time passed', { priceStatus: 'declined', price: '40.00' }, false],
  ['no requested time', { requestedStart: null }, true],
])('pending, %s: can quote %p', async (_name, overrides, can) => {
  getRequestMock.mockResolvedValue({ request: { ...job, ...overrides } });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.canQuote(PASSED)).toBe(can);
  expect(store.hasFooterAction(PASSED)).toBe(can);
});

test.each<[RequestStatus, PriceStatus, string | null, { label: string; price: string } | null]>([
  ['pending', 'none', null, null],
  ['pending', 'proposed', '40.00', { label: 'Quote sent', price: '40.00' }],
  ['pending', 'declined', '40.00', null],
  ['scheduled', 'accepted', '40.00', { label: 'Agreed price', price: '40.00' }],
  ['in_progress', 'proposed', '40.00', { label: 'Agreed price', price: '40.00' }],
])('%s with a %s quote of %p shows %p', async (status, priceStatus, price, expected) => {
  getRequestMock.mockResolvedValue({ request: { ...job, status, priceStatus, price } });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.priceSummary).toEqual(expected);
});

// The phone's clock an hour after the fixture's requested start (9 Nov 10:00 in
// Beirut, UTC+2), and a week before it.
const PASSED = new Date(Date.UTC(2026, 10, 9, 9, 0));
const EARLY = new Date(Date.UTC(2026, 10, 2, 8, 0));

test.each<[string, Partial<RequestDetails>, Date, string | null]>([
  [
    'pending with no quote, its time passed',
    {},
    PASSED,
    'The time Rana Khoury asked for has passed. They need to pick a new time before you can quote.',
  ],
  [
    'pending with a quote sent, its time passed',
    { priceStatus: 'proposed', price: '40.00' },
    PASSED,
    "The time Rana Khoury asked for has passed. They'll pick a new one when they accept your quote.",
  ],
  ['pending, its time still ahead', {}, EARLY, null],
  ['pending with no requested time', { requestedStart: null }, PASSED, null],
  [
    'booked, past its requested time',
    { status: 'scheduled', priceStatus: 'accepted' },
    PASSED,
    null,
  ],
])('pastTimeNotice, %s', async (_name, overrides, now, expected) => {
  getRequestMock.mockResolvedValue({ request: { ...job, ...overrides } });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.pastTimeNotice(now)).toBe(expected);
});

const START = '2026-11-09T10:00:00.000';
const when = `${formatDay(START)}, ${formatTime(START)}`;

test.each<[string, RequestVisit[], Date, string | null]>([
  ['booked for today', [visit('scheduled')], new Date(2026, 10, 9, 8, 0), null],
  ['booked for another day', [visit('scheduled')], new Date(2026, 10, 7, 8, 0), START],
  ['no visit waiting', [visit('in_progress')], new Date(2026, 10, 7, 8, 0), null],
])('offDayStart, %s', async (_name, visits, now, expected) => {
  getRequestMock.mockResolvedValue({
    request: { ...job, status: 'scheduled', priceStatus: 'accepted', visits },
  });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.offDayStart(now)).toBe(expected);
});

test.each<[string, Partial<RequestDetails>, string | null]>([
  ['a request to quote', {}, 'Rana Khoury is waiting for your quote.'],
  [
    'a quote sent',
    { priceStatus: 'proposed', price: '40.00' },
    'Waiting for Rana Khoury to accept your quote of $40.00.',
  ],
  [
    'a declined quote',
    { priceStatus: 'declined', price: '40.00' },
    'Rana Khoury declined your quote of $40.00. Send a new one or decline the request.',
  ],
  [
    'a declined quote without a price',
    { priceStatus: 'declined' },
    'Rana Khoury declined your quote. Send a new one or decline the request.',
  ],
  [
    'booked',
    { status: 'scheduled', priceStatus: 'accepted', price: '40.00', visits: [visit('scheduled')] },
    `Booked for ${when}. Start the job when you arrive.`,
  ],
  ['booked, no visit yet', { status: 'scheduled', priceStatus: 'accepted', price: '40.00' }, null],
  [
    'a new price waiting',
    {
      status: 'in_progress',
      priceStatus: 'proposed',
      price: '40.00',
      revisedPrice: '55.00',
      visits: [visit('in_progress')],
    },
    'Waiting for Rana Khoury to accept the new price of $55.00. You can complete the job once they answer.',
  ],
  [
    'a visit under way',
    {
      status: 'in_progress',
      priceStatus: 'accepted',
      price: '40.00',
      visits: [visit('in_progress')],
    },
    'Visit under way. Mark the job complete when the work is done, or add a follow-up visit.',
  ],
  [
    'between visits',
    {
      status: 'in_progress',
      priceStatus: 'accepted',
      price: '40.00',
      visits: [visit('done'), visit('scheduled')],
    },
    `Next visit: ${when}. Start it when you arrive.`,
  ],
  [
    'done, not paid',
    { status: 'completed', priceStatus: 'accepted', price: '40.00' },
    'Job done. Mark it paid once Rana Khoury pays you $40.00 in cash.',
  ],
  [
    'done and paid',
    { status: 'completed', priceStatus: 'accepted', price: '40.00', paidAt: START },
    `Paid in cash on ${formatDate(START)}. Nothing left to do.`,
  ],
  ['declined by the provider', { status: 'rejected' }, null],
  ['cancelled', { status: 'cancelled' }, null],
])('next step, %s', async (_name, overrides, expected) => {
  getRequestMock.mockResolvedValue({ request: { ...job, ...overrides } });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.nextStep(EARLY)).toBe(expected);
});

test('a booked visit not started 15 minutes past its start points to start or call', async () => {
  getRequestMock.mockResolvedValue({
    request: { ...job, status: 'scheduled', priceStatus: 'accepted', visits: [visit('scheduled')] },
  });
  const store = new ProviderJobStore();
  await store.open('r-1');

  // 10:15 in Beirut, inside the 10:00–11:00 window.
  const late = new Date(Date.UTC(2026, 10, 9, 8, 15));

  expect(store.isRunningLate(EARLY)).toBe(false);
  expect(store.isRunningLate(late)).toBe(true);
  expect(store.nextStep(late)).toBe(
    `This visit was booked for ${formatTime('2026-11-09T10:00:00.000')} and hasn't started. Start it when you arrive. If you're running late, call Rana Khoury or propose a new time.`,
  );
});

test('a booked visit whose window ended with no start asks whether it happened', async () => {
  getRequestMock.mockResolvedValue({
    request: { ...job, status: 'scheduled', priceStatus: 'accepted', visits: [visit('scheduled')] },
  });
  const store = new ProviderJobStore();
  await store.open('r-1');
  // 10:59 and 11:00 in Beirut.
  const beforeEnd = new Date(Date.UTC(2026, 10, 9, 8, 59));

  expect(store.isMissed(beforeEnd)).toBe(false);
  expect(store.isMissed(PASSED)).toBe(true);
  expect(store.isRunningLate(PASSED)).toBe(false);
  expect(store.nextStep(PASSED)).toBe(
    `Did this visit happen? It was booked for ${bookedWindow(visit('scheduled'))} and never started.`,
  );
  // The provider's move, so the card is brand blue; the slip names it.
  expect(store.nextStepTone(beforeEnd)).toBe('default');
  expect(store.nextStepTone(PASSED)).toBe('action');
  expect(store.slip(beforeEnd)).toBe(RUNNING_LATE);
  expect(store.slip(PASSED)).toBe(MISSED_VISIT);
  // Start stays: the server allows a late start.
  expect(store.canStart).toBe(true);
});

test('a missed follow-up visit on a job under way asks too', async () => {
  const done = { ...visit('done'), scheduledStart: '2026-11-08T10:00:00.000' };
  getRequestMock.mockResolvedValue({
    request: {
      ...job,
      status: 'in_progress',
      priceStatus: 'accepted',
      visits: [done, visit('scheduled')],
    },
  });
  const store = new ProviderJobStore();
  await store.open('r-1');

  expect(store.isMissed(PASSED)).toBe(true);
  expect(store.nextStep(PASSED)).toBe(
    `Did this visit happen? It was booked for ${bookedWindow(visit('scheduled'))} and never started.`,
  );
});

test('an open new time still leads over a missed visit', async () => {
  const proposed: RequestVisit = {
    ...visit('scheduled'),
    proposedStart: '2026-11-12T10:00:00.000',
    proposedBy: 'customer',
  };
  getRequestMock.mockResolvedValue({
    request: { ...job, status: 'scheduled', priceStatus: 'accepted', visits: [proposed] },
  });
  const store = new ProviderJobStore();
  await store.open('r-1');

  expect(store.isMissed(PASSED)).toBe(true);
  expect(store.nextStep(PASSED)).toBe(
    `Rana Khoury proposed a new time: ${formatDay('2026-11-12T10:00:00.000')}, ${formatTime('2026-11-12T10:00:00.000')}.`,
  );
});

test.each<[string, Partial<RequestDetails>, boolean]>([
  ['a request to quote', {}, true],
  ['a declined quote', { priceStatus: 'declined', price: '40.00' }, true],
  ['a quote sent', { priceStatus: 'proposed', price: '40.00' }, false],
  ['a booked job', { status: 'scheduled', priceStatus: 'accepted', price: '40.00' }, false],
])('isYourTurn, %s', async (_name, overrides, expected) => {
  const store = new ProviderJobStore();
  expect(store.isYourTurn).toBe(false);
  getRequestMock.mockResolvedValue({ request: { ...job, ...overrides } });

  await store.open('r-1');

  expect(store.isYourTurn).toBe(expected);
});

test.each<[RequestStatus, PriceStatus, string | null, boolean]>([
  ['pending', 'none', null, true],
  ['pending', 'proposed', null, false],
  ['scheduled', 'accepted', null, true],
  ['in_progress', 'accepted', null, true],
  ['completed', 'accepted', null, true],
  ['completed', 'accepted', '2026-11-09T12:30:00.000', false],
  ['cancelled', 'accepted', null, false],
])(
  '%s with a %s quote, paid %p: a footer action %p',
  async (status, priceStatus, paidAt, expected) => {
    const visits = status === 'in_progress' ? [visit('in_progress')] : [];
    getRequestMock.mockResolvedValue({ request: { ...job, status, priceStatus, paidAt, visits } });
    const store = new ProviderJobStore();
    expect(store.hasFooterAction(EARLY)).toBe(false);

    await store.open('r-1');

    expect(store.hasFooterAction(EARLY)).toBe(expected);
  },
);

test.each<[RequestStatus, PriceStatus, string | null, [boolean, boolean, boolean]]>([
  ['pending', 'proposed', null, [false, false, false]],
  ['scheduled', 'accepted', null, [true, false, false]],
  ['in_progress', 'accepted', null, [false, true, false]],
  ['in_progress', 'proposed', null, [false, false, false]],
  ['completed', 'accepted', null, [false, false, true]],
  ['completed', 'accepted', '2026-11-09T12:30:00.000', [false, false, false]],
  ['cancelled', 'accepted', null, [false, false, false]],
])(
  '%s with a %s quote, paid %p: start, complete, mark paid %p',
  async (status, priceStatus, paidAt, [start, complete, markPaid]) => {
    const visits = status === 'in_progress' ? [visit('in_progress')] : [];
    getRequestMock.mockResolvedValue({ request: { ...job, status, priceStatus, paidAt, visits } });
    const store = new ProviderJobStore();

    await store.open('r-1');

    expect([store.canStart, store.canComplete, store.canMarkPaid]).toEqual([
      start,
      complete,
      markPaid,
    ]);
  },
);

test.each<[VisitStatus[], [boolean, boolean, boolean]]>([
  [['in_progress'], [false, true, true]],
  [
    ['done', 'in_progress'],
    [false, true, true],
  ],
  [
    ['done', 'scheduled'],
    [true, false, false],
  ],
  [
    ['in_progress', 'scheduled'],
    [false, false, false],
  ],
  [['done'], [false, false, false]],
  [[], [false, false, false]],
])('in progress with visits %j: start, complete, add follow-up %j', async (statuses, expected) => {
  const visits = statuses.map(visit);
  getRequestMock.mockResolvedValue({
    request: { ...job, status: 'in_progress', priceStatus: 'accepted', visits },
  });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect([store.canStart, store.canComplete, store.canAddFollowUp]).toEqual(expected);
});

test.each<[string, RequestStatus, VisitStatus[], string | null]>([
  ['no visits', 'scheduled', [], null],
  ['a booked visit', 'scheduled', ['scheduled'], 'v-scheduled'],
  ['a done visit and a follow-up', 'in_progress', ['done', 'scheduled'], 'v-scheduled'],
  ['a running visit first', 'in_progress', ['in_progress', 'scheduled'], 'v-in_progress'],
  ['a visit on the way', 'scheduled', ['en_route'], 'v-en_route'],
  ['every visit closed', 'in_progress', ['done', 'cancelled'], null],
  ['a completed job', 'completed', ['done'], null],
  ['a cancelled job, its visit still open', 'cancelled', ['scheduled'], null],
])('nextVisit, %s', async (_name, status, statuses, expected) => {
  getRequestMock.mockResolvedValue({
    request: { ...job, status, priceStatus: 'accepted', visits: statuses.map(visit) },
  });
  const store = new ProviderJobStore();
  await store.open('r-1');

  expect(store.nextVisit?.id ?? null).toBe(expected);
});

test('nextVisit is null before a job loads', () => {
  expect(new ProviderJobStore().nextVisit).toBeNull();
});

test.each<[RequestStatus, string]>([
  ['scheduled', 'Start job'],
  ['in_progress', 'Start next visit'],
])('a %s job starts with "%s"', async (status, expected) => {
  getRequestMock.mockResolvedValue({
    request: { ...job, status, priceStatus: 'accepted', visits: [visit('scheduled')] },
  });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.startLabel).toBe(expected);
});

test.each<[RequestStatus, boolean]>([
  ['pending', true],
  ['scheduled', true],
  ['in_progress', true],
  ['completed', false],
  ['rejected', false],
  ['cancelled', false],
])('a %s job, parts editable: %s', async (status, expected) => {
  getRequestMock.mockResolvedValue({ request: { ...job, status } });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.canEditParts).toBe(expected);
  expect(store.parts).toEqual(brief().items);
});

test.each<RequestStatus>(['pending', 'scheduled', 'completed', 'cancelled'])(
  'a %s job takes no follow-up, even with a visit running',
  async (status) => {
    getRequestMock.mockResolvedValue({
      request: { ...job, status, visits: [visit('in_progress')] },
    });
    const store = new ProviderJobStore();

    await store.open('r-1');

    expect(store.canAddFollowUp).toBe(false);
  },
);

test.each<[string, typeof startRequestMock, (store: ProviderJobStore) => Promise<void>]>([
  ['start', startRequestMock, (store) => store.start()],
  ['complete', completeRequestMock, (store) => store.complete()],
  ['markPaid', markRequestPaidMock, (store) => store.markPaid()],
])('%s sends once and shows what the refetch returns', async (_, mock, run) => {
  const store = new ProviderJobStore();
  await store.open('r-1');
  mock.mockResolvedValue({ request: bareRequest });
  const next = { ...job, status: 'in_progress' as const };
  getRequestMock.mockResolvedValueOnce({ request: next });

  await run(store);

  expect(mock).toHaveBeenCalledTimes(1);
  expect(mock).toHaveBeenCalledWith('r-1');
  expect(getRequestMock).toHaveBeenCalledTimes(2);
  expect(store.job).toEqual(next);
  expect(store.actionInFlight).toBeNull();
  expect(store.actionError).toBeNull();
  expect(jobTimelineStore.reloadFor).toHaveBeenCalledWith('r-1');
});

test('a complete the server took opens the success sheet, once it answered', async () => {
  getRequestMock.mockResolvedValue({ request: { ...job, status: 'in_progress' } });
  const store = new ProviderJobStore();
  await store.open('r-1');
  completeRequestMock.mockResolvedValue({ request: bareRequest });
  getRequestMock.mockResolvedValueOnce({ request: { ...job, status: 'completed' } });

  const completing = store.complete();
  expect(store.completed).toBe(false);
  await completing;

  expect(store.completed).toBe(true);
  store.dismissCompleted();
  expect(store.completed).toBe(false);
});

test('a refused complete opens no success sheet', async () => {
  getRequestMock.mockResolvedValue({ request: { ...job, status: 'in_progress' } });
  const store = new ProviderJobStore();
  await store.open('r-1');
  completeRequestMock.mockRejectedValue(new ApiError(409, 'CONFLICT', 'Job changed'));

  await store.complete();

  expect(store.completed).toBe(false);
});

test('a complete the server refuses says the job changed and shows the latest', async () => {
  getRequestMock.mockResolvedValue({ request: { ...job, status: 'in_progress' } });
  const store = new ProviderJobStore();
  await store.open('r-1');
  completeRequestMock.mockRejectedValue(
    new ApiError(409, 'CONFLICT', "A revised quote is still waiting for the customer's answer"),
  );
  const cancelled = { ...job, status: 'cancelled' as const };
  getRequestMock.mockResolvedValueOnce({ request: cancelled });

  await store.complete();

  expect(store.actionError).toBe(JOB_CHANGED_MESSAGE);
  expect(store.job).toEqual(cancelled);
  expect(completeRequestMock).toHaveBeenCalledTimes(1);
});

test('a tap on mark paid while starting sends nothing', async () => {
  const store = new ProviderJobStore();
  await store.open('r-1');
  startRequestMock.mockReturnValue(deferred<RequestActionResponse>().promise);

  void store.start();
  await store.markPaid();

  expect(markRequestPaidMock).not.toHaveBeenCalled();
  expect(store.actionInFlight).toBe('start');
});

test.each<[RequestStatus, PriceStatus, string | null, boolean, string | null]>([
  ['in_progress', 'accepted', null, true, null],
  ['in_progress', 'proposed', '60.00', false, '60.00'],
  ['scheduled', 'accepted', null, false, null],
  ['pending', 'proposed', null, false, null],
  ['completed', 'accepted', null, false, null],
])(
  '%s with a %s quote, revised %p: can revise %s, revision sent %p',
  async (status, priceStatus, revisedPrice, canRevise, sent) => {
    getRequestMock.mockResolvedValue({
      request: { ...job, status, priceStatus, price: '40.00', revisedPrice },
    });
    const store = new ProviderJobStore();

    await store.open('r-1');

    expect(store.canRevise).toBe(canRevise);
    expect(store.revisionSent).toBe(sent);
  },
);

test.each<[RequestStatus, boolean]>([
  ['pending', false],
  ['scheduled', false],
  ['in_progress', true],
  ['completed', false],
])('cancelling a %s job asks whether work was done: %s', async (status, expected) => {
  getRequestMock.mockResolvedValue({ request: { ...job, status } });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.asksWorkDone).toBe(expected);
});

test.each<[string, RequestStatus, PriceStatus, string | null, VisitStatus[], string | null]>([
  ['completable', 'in_progress', 'accepted', null, ['in_progress'], null],
  [
    'a new price waiting',
    'in_progress',
    'proposed',
    '60.00',
    ['in_progress'],
    'Mark it complete once Rana Khoury answers the new price of $60.00.',
  ],
  [
    'a follow-up not started',
    'in_progress',
    'accepted',
    null,
    ['done', 'scheduled'],
    'Start the next visit first, then mark the job complete.',
  ],
  [
    'no open visit',
    'in_progress',
    'accepted',
    null,
    ['done'],
    "It can't be marked complete right now.",
  ],
  ['a booked job', 'scheduled', 'accepted', null, ['scheduled'], null],
])(
  '%s: what keeps it from completing',
  async (_, status, priceStatus, revisedPrice, statuses, expected) => {
    getRequestMock.mockResolvedValue({
      request: { ...job, status, priceStatus, revisedPrice, visits: statuses.map(visit) },
    });
    const store = new ProviderJobStore();

    await store.open('r-1');

    expect(store.completeBlocker).toBe(expected);
  },
);

test.each<[RequestStatus, boolean]>([
  ['pending', false],
  ['scheduled', true],
  ['in_progress', true],
  ['completed', true],
  ['cancelled', false],
  ['rejected', false],
])('a %s job takes photos: %s', async (status, expected) => {
  getRequestMock.mockResolvedValue({ request: { ...job, status } });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.canAddPhotos).toBe(expected);
});

test.each<[string, RequestStatus, RequestVisit[], boolean]>([
  ['a scheduled job', 'scheduled', [visit('scheduled')], true],
  ['a pending job', 'pending', [], false],
  ['a visit under way', 'in_progress', [visit('in_progress')], false],
  ['a follow-up after a finished visit', 'in_progress', [visit('done'), visit('scheduled')], true],
  ['a completed job', 'completed', [visit('done')], false],
])('canAddToCalendar, %s', async (_name, status, visits, expected) => {
  getRequestMock.mockResolvedValue({ request: { ...job, status, visits } });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.canAddToCalendar).toBe(expected);
});

test("addToCalendar hands over the next visit, unchanged, with the customer's name", async () => {
  getRequestMock.mockResolvedValue({
    request: { ...job, status: 'scheduled', visits: [visit('scheduled')] },
  });
  addVisitToCalendarMock.mockResolvedValue(undefined);
  const store = new ProviderJobStore();
  await store.open('r-1');

  await store.addToCalendar();

  expect(addVisitToCalendarMock).toHaveBeenCalledWith({
    title: 'Fixify: Plumber for Rana Khoury',
    start: '2026-11-09T10:00:00.000',
    end: '2026-11-09T11:00:00.000',
    location: 'Hamra, Bliss St',
    notes: 'Water under the kitchen sink',
  });
  expect(store.calendarError).toBeNull();
});

test('a calendar that fails to open says so until the job reloads', async () => {
  getRequestMock.mockResolvedValue({
    request: { ...job, status: 'scheduled', visits: [visit('scheduled')] },
  });
  addVisitToCalendarMock.mockRejectedValue(new Error('No calendar app'));
  const store = new ProviderJobStore();
  await store.open('r-1');

  await store.addToCalendar();
  expect(store.calendarError).toBe("Couldn't open your calendar.");

  await store.refresh();
  expect(store.calendarError).toBeNull();
});

test('a job booked without a pin has no directions', async () => {
  getRequestMock.mockResolvedValue({ request: job });
  const store = new ProviderJobStore();
  await store.open('r-1');

  expect(store.pin).toBeNull();
  await store.openDirections();
  expect(openUrlMock).not.toHaveBeenCalled();
});

test.each(['pending', 'scheduled', 'in_progress', 'completed', 'rejected', 'cancelled'] as const)(
  'a pinned %s job opens Google Maps at the pin',
  async (status) => {
    getRequestMock.mockResolvedValue({
      request: { ...job, status, latitude: 33.8961, longitude: 35.4783 },
    });
    openUrlMock.mockResolvedValue(undefined);
    const store = new ProviderJobStore();
    await store.open('r-1');

    expect(store.pin).toEqual({ latitude: 33.8961, longitude: 35.4783 });
    await store.openDirections();

    expect(openUrlMock).toHaveBeenCalledWith(
      'https://www.google.com/maps/search/?api=1&query=33.8961,35.4783',
    );
    expect(store.directionsError).toBeNull();
  },
);

test('maps that fail to open say so until the job reloads', async () => {
  getRequestMock.mockResolvedValue({
    request: { ...job, latitude: 33.8961, longitude: 35.4783 },
  });
  openUrlMock.mockRejectedValue(new Error('No Activity found to handle Intent'));
  const store = new ProviderJobStore();
  await store.open('r-1');

  await store.openDirections();
  expect(store.directionsError).toBe(DIRECTIONS_ERROR_MESSAGE);

  await store.refresh();
  expect(store.directionsError).toBeNull();
});

test('call opens the dialer with the customer’s number', async () => {
  openDialerMock.mockResolvedValue(undefined);
  const store = new ProviderJobStore();
  await store.open('r-1');

  await store.call();

  expect(openDialerMock).toHaveBeenCalledWith('+961 70 123 456');
  expect(store.callError).toBeNull();
});

test('a dialer that fails to open shows the number until sign-out', async () => {
  openDialerMock.mockRejectedValue(new Error('No Activity found to handle Intent'));
  const store = new ProviderJobStore();
  await store.open('r-1');

  await store.call();
  expect(store.callError).toBe("Couldn't open your phone app. The number is +961 70 123 456.");

  store.reset();
  expect(store.callError).toBeNull();
});

test('sign-out during a load drops it', async () => {
  const late = deferred<IssueCardResponse>();
  getIssueCardMock.mockReturnValueOnce(late.promise);
  const loading = providerJobStore.open('r-1');

  signOut();
  late.resolve({ issueCard: brief() });
  await loading;

  expect(providerJobStore.jobId).toBeNull();
  expect(providerJobStore.job).toBeNull();
  expect(providerJobStore.brief).toBeNull();
  expect(providerJobStore.isLoading).toBe(false);
});

const NEW_START = '2026-11-10T14:00:00.000';
// 13:00 and 14:01 in Beirut (UTC+2 in November).
const BEFORE_NEW_START = new Date(Date.UTC(2026, 10, 10, 11, 0));
const AFTER_NEW_START = new Date(Date.UTC(2026, 10, 10, 12, 1));
const booked: RequestDetails = {
  ...job,
  status: 'scheduled',
  priceStatus: 'accepted',
  visits: [{ ...visit('scheduled'), proposedStart: NEW_START, proposedBy: 'customer' }],
};

test("the customer's new time waits on the provider, and leads the next step in blue", async () => {
  getRequestMock.mockResolvedValue({ request: booked });
  const store = new ProviderJobStore();
  await store.open('r-1');

  expect(store.proposal).toEqual({ start: NEW_START, isMine: false });
  expect(store.canProposeTime).toBe(false);
  expect(store.nextStepTone()).toBe('action');
  expect(store.proposalExpired(BEFORE_NEW_START)).toBe(false);
  expect(store.nextStep(BEFORE_NEW_START)).toBe(
    `Rana Khoury proposed a new time: ${formatDay(NEW_START)}, ${formatTime(NEW_START)}.`,
  );
});

test("the customer's new time, once passed, still waits on the provider to keep the current one", async () => {
  getRequestMock.mockResolvedValue({ request: booked });
  const store = new ProviderJobStore();
  await store.open('r-1');

  expect(store.proposalExpired(AFTER_NEW_START)).toBe(true);
  expect(store.nextStepTone()).toBe('action');
  expect(store.nextStep(AFTER_NEW_START)).toBe('The time Rana Khoury proposed has passed.');
});

test("the provider's own new time, once passed, is theirs to withdraw", async () => {
  getRequestMock.mockResolvedValue({
    request: {
      ...booked,
      visits: [{ ...visit('scheduled'), proposedStart: NEW_START, proposedBy: 'provider' }],
    },
  });
  const store = new ProviderJobStore();
  await store.open('r-1');

  expect(store.proposalExpired(AFTER_NEW_START)).toBe(true);
  expect(store.nextStep(AFTER_NEW_START)).toBe('The time you proposed has passed.');
});

test('with no proposal, a booked visit can get a new time of the same length', async () => {
  getRequestMock.mockResolvedValue({
    request: { ...booked, visits: [visit('scheduled')] },
  });
  const store = new ProviderJobStore();
  await store.open('r-1');

  expect(store.canProposeTime).toBe(true);
  expect(store.visitLength).toBe(60);
  expect(store.nextStepTone(EARLY)).toBe('default');
});

test('a refused accept shows with the proposal, not in the footer', async () => {
  getRequestMock.mockResolvedValue({ request: booked });
  const store = new ProviderJobStore();
  await store.open('r-1');
  acceptVisitTimeMock.mockRejectedValue(
    new ApiError(409, 'CONFLICT', 'That time overlaps another booking with this provider.'),
  );

  await store.acceptTime();

  expect(acceptVisitTimeMock).toHaveBeenCalledWith('r-1', 'v-scheduled');
  expect(store.timeError).toBe(TIME_TAKEN_MESSAGE);
  expect(store.otherActionError).toBeNull();
  expect(store.actionInFlight).toBeNull();
});

test("accepting a time on the customer's other booking shows the server's text", async () => {
  getRequestMock.mockResolvedValue({ request: booked });
  const store = new ProviderJobStore();
  await store.open('r-1');
  acceptVisitTimeMock.mockRejectedValue(
    new ApiError(409, 'CUSTOMER_TIME_CONFLICT', 'The customer has another booking at that time.'),
  );

  await store.acceptTime();

  expect(store.timeError).toBe('The customer has another booking at that time.');
  expect(acceptVisitTimeMock).toHaveBeenCalledTimes(1);
});

// A visit under way since 9 Nov 10:00 in Beirut (08:00 UTC).
const STARTED = '2026-11-09T10:00:00.000';
const runningSince = (start: string | null): RequestDetails => ({
  ...job,
  status: 'in_progress',
  priceStatus: 'accepted',
  price: '40.00',
  visits: [{ ...visit('in_progress'), actualStart: start }],
});

test.each<[string, RequestDetails, Date, boolean]>([
  ['a day less a minute', runningSince(STARTED), new Date(Date.UTC(2026, 10, 10, 7, 59)), false],
  ['a day', runningSince(STARTED), new Date(Date.UTC(2026, 10, 10, 8, 0)), true],
  ['a day, with no start time', runningSince(null), new Date(Date.UTC(2026, 10, 11, 8, 0)), false],
])('a visit under way for %s: reminded %p', async (_name, request, now, expected) => {
  getRequestMock.mockResolvedValue({ request });
  const store = new ProviderJobStore();
  await store.open('r-1');

  expect(store.isLongRunning(now)).toBe(expected);
  expect(store.nextStepTone(now)).toBe(expected ? 'action' : 'default');
  expect(store.nextStep(now)).toBe(
    expected
      ? `Started ${formatDay(STARTED)}, ${formatTime(STARTED)}. If the work is done, mark the job complete; if it needs another day, add a follow-up visit.`
      : 'Visit under way. Mark the job complete when the work is done, or add a follow-up visit.',
  );
});

test('a new price waiting still leads a visit under way over a day', async () => {
  getRequestMock.mockResolvedValue({
    request: { ...runningSince(STARTED), priceStatus: 'proposed', revisedPrice: '55.00' },
  });
  const store = new ProviderJobStore();
  await store.open('r-1');

  expect(store.nextStep(new Date(Date.UTC(2026, 10, 11, 8, 0)))).toBe(
    'Waiting for Rana Khoury to accept the new price of $55.00. You can complete the job once they answer.',
  );
});

test.each<[string, string, string]>([
  ['the server expired', 'request_expired', 'Expired'],
  ['the customer cancelled', 'request_cancelled', 'Cancelled'],
])('a cancelled job %s', async (_name, type, label) => {
  getRequestMock.mockResolvedValue({ request: { ...job, status: 'cancelled' } });
  Object.assign(jobTimelineStore, {
    jobId: 'r-1',
    entries: [{ id: 'e-1', type, at: '2026-11-10T10:00:00.000', actor: null, details: null }],
  });
  const store = new ProviderJobStore();

  await store.open('r-1');

  expect(store.statusView?.label).toBe(label);
});
