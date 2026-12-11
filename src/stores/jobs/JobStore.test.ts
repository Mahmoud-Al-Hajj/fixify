import { beforeEach, expect, jest, test } from '@jest/globals';

import {
  acceptQuote,
  acceptVisitTime,
  cancelRequest,
  changeRequestedStart,
  declineQuote,
  declineVisitTime,
  getIssueCard,
  getRequest,
  withdrawVisitTime,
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
import { addVisitToCalendar } from '@/lib/calendar';
import { CANCEL_WINDOW_CLOSED_MESSAGE } from '@/lib/cancelWindow';
import { formatDay, formatTime } from '@/lib/dateTime';
import { DETAIL_STATE } from '@/lib/detailState';
import type { RequestStatus } from '@/lib/enums';
import { bookedWindow } from '@/lib/jobStatus';
import { openDialer } from '@/lib/phone';
import { authStore } from '@/stores/auth/AuthStore';
import { OWN_BOOKING_MESSAGE } from '@/stores/booking/BookingFormStore';
import { jobTimelineStore } from '@/stores/jobs/JobTimelineStore';

import {
  JOB_CHANGED_MESSAGE,
  JOB_NOT_FOUND_MESSAGE,
  JobStore,
  jobStore,
  REQUESTED_TIME_PASSED_MESSAGE,
  SLOT_TAKEN_MESSAGE,
  TIME_NOT_CHANGED_MESSAGE,
  TIME_REFUSED_MESSAGE,
  TIME_TAKEN_MESSAGE,
} from './JobStore';

jest.mock('@/lib/phone', () => ({ openDialer: jest.fn() }));
jest.mock('@/lib/calendar', () => ({
  addVisitToCalendar: jest.fn(),
  CALENDAR_ERROR_MESSAGE: "Couldn't open your calendar.",
}));
jest.mock('@/api/requests', () => ({
  getRequest: jest.fn(),
  getIssueCard: jest.fn(),
  acceptQuote: jest.fn(),
  declineQuote: jest.fn(),
  cancelRequest: jest.fn(),
  changeRequestedStart: jest.fn(),
  acceptVisitTime: jest.fn(),
  declineVisitTime: jest.fn(),
  withdrawVisitTime: jest.fn(),
  // Plain logic over the error, kept real.
  conflictingRequestId:
    jest.requireActual<typeof import('@/api/requests')>('@/api/requests').conflictingRequestId,
}));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));
jest.mock('@/lib/audio', () => ({ openClip: jest.fn() }));
jest.mock('@/stores/jobs/JobTimelineStore', () => ({
  jobTimelineStore: { reloadFor: jest.fn(), jobId: null, entries: [] },
}));

const getRequestMock = jest.mocked(getRequest);
const getIssueCardMock = jest.mocked(getIssueCard);
const acceptQuoteMock = jest.mocked(acceptQuote);
const declineQuoteMock = jest.mocked(declineQuote);
const cancelRequestMock = jest.mocked(cancelRequest);
const changeRequestedStartMock = jest.mocked(changeRequestedStart);
const acceptVisitTimeMock = jest.mocked(acceptVisitTime);
const declineVisitTimeMock = jest.mocked(declineVisitTime);
const withdrawVisitTimeMock = jest.mocked(withdrawVisitTime);
const openDialerMock = jest.mocked(openDialer);
const addVisitToCalendarMock = jest.mocked(addVisitToCalendar);

// Captured before beforeEach resets the mocks. JobStore imports JobsStore,
// which registers its own reset first, so JobStore's is the last one.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';
// The phone's clock around the fixture's requested start, 9 Nov 10:00 in
// Beirut (UTC+2): a week before it, and an hour after it.
const BEFORE = new Date(Date.UTC(2026, 10, 2, 8, 0));
const AFTER = new Date(Date.UTC(2026, 10, 9, 9, 0));

const visit: RequestVisit = {
  id: 'v-1',
  status: 'scheduled',
  scheduledStart: '2026-11-09T10:00:00.000',
  scheduledEnd: '2026-11-09T11:00:00.000',
  actualStart: null,
  proposedStart: null,
  proposedBy: null,
};

function request(overrides: Partial<ServiceRequest> = {}): ServiceRequest {
  return {
    id: 'r-1',
    customerId: 'c-1',
    providerId: 'p-1',
    categoryId: 1,
    intakeSessionId: null,
    serviceType: null,
    description: 'Kitchen socket sparks',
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
    respondedAt: null,
    completedAt: null,
    rejectReason: null,
    returnOfRequestId: null,
    ...overrides,
  };
}

function details(overrides: Partial<RequestDetails> = {}): RequestDetails {
  return {
    ...request(),
    categoryName: 'Electrician',
    otherPartyName: 'Nour Khalil',
    otherPartyPhone: '+961 3 555 012',
    visits: [],
    hasReview: false,
    revisionReason: null,
    items: [],
    cancelWindow: null,
    returnOf: null,
    ...overrides,
  };
}

const quoted = details();
const scheduled = details({
  status: 'scheduled',
  priceStatus: 'accepted',
  respondedAt: '2026-11-06T09:30:02.004',
  visits: [visit],
});

// An action's own response; the store must not use it for what it shows.
function actionResponse(overrides: Partial<ServiceRequest> = {}): RequestActionResponse {
  return { request: request(overrides) };
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

// A job booked from a search: no session, so nothing in its brief.
function brief(overrides: Partial<IssueCard> = {}): IssueCard {
  return {
    request: request(),
    aiStatus: null,
    diagnosis: null,
    isLate: false,
    messages: [],
    items: [],
    ...overrides,
  };
}

beforeEach(() => {
  jest.resetAllMocks();
  getRequestMock.mockResolvedValue({ request: quoted });
  getIssueCardMock.mockResolvedValue({ issueCard: brief() });
});

async function opened(job: RequestDetails = quoted): Promise<JobStore> {
  getRequestMock.mockResolvedValueOnce({ request: job });
  const store = new JobStore();
  await store.open(job.id);
  return store;
}

test('open loads the job', async () => {
  const store = await opened();

  expect(getRequestMock).toHaveBeenCalledWith('r-1');
  expect(store.job).toEqual(quoted);
  expect(store.isLoading).toBe(false);
  expect(store.error).toBeNull();
});

test('another job starts from nothing', async () => {
  const store = await opened();
  getRequestMock.mockReturnValueOnce(deferred<RequestDetailsResponse>().promise);

  void store.open('r-2');

  expect(store.jobId).toBe('r-2');
  expect(store.job).toBeNull();
});

test('an older response never overwrites a newer one', async () => {
  const store = new JobStore();
  const first = deferred<RequestDetailsResponse>();
  const second = deferred<RequestDetailsResponse>();
  getRequestMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

  const older = store.open('r-1');
  const newer = store.refresh();
  second.resolve({ request: scheduled });
  await newer;
  first.resolve({ request: quoted });
  await older;

  expect(store.job).toEqual(scheduled);
  expect(store.isLoading).toBe(false);
});

test('a 404 says the job could not be found', async () => {
  getRequestMock.mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'Request not found'));
  const store = new JobStore();

  await store.open('r-9');

  expect(store.error).toBe(JOB_NOT_FOUND_MESSAGE);
  expect(store.job).toBeNull();
});

test.each([
  ['an unknown status', { status: 'quoted' }],
  ['a malformed revised price', { revisedPrice: '55.5' }],
  ['a visit with an unknown status', { visits: [{ ...visit, status: 'arrived' }] }],
  ['a visit time with an offset', { visits: [{ ...visit, scheduledStart: '2026-11-09T08:00Z' }] }],
])('%s is an error, never rendered', async (_, overrides) => {
  getRequestMock.mockResolvedValue({ request: { ...quoted, ...overrides } as RequestDetails });
  const store = new JobStore();

  await store.open('r-1');

  expect(store.error).toBe(GENERIC_MESSAGE);
  expect(store.job).toBeNull();
});

test('a proposed quote on a pending job can be answered', async () => {
  const store = await opened();

  expect(store.canRespondToQuote).toBe(true);
  expect(store.isRevisedQuote).toBe(false);
  expect(store.quotedPrice).toBe('40.00');
});

test('the parts are the ones the server sent, and none before a job loads', async () => {
  const items = [
    {
      id: 'i1',
      name: 'Trap washer',
      quantity: 2,
      unit: 'piece',
      estimatedUnitPrice: '5.00',
      source: 'provider' as const,
    },
  ];
  const store = await opened(details({ items }));

  expect(store.parts).toEqual(items);
  expect(new JobStore().parts).toEqual([]);
});

test('a revised quote mid-job shows the revised price', async () => {
  const store = await opened(
    details({ status: 'in_progress', priceStatus: 'proposed', revisedPrice: '65.00' }),
  );

  expect(store.canRespondToQuote).toBe(true);
  expect(store.isRevisedQuote).toBe(true);
  expect(store.quotedPrice).toBe('65.00');
});

test.each<[string, Partial<RequestDetails>, string | null]>([
  ['no quote yet', { priceStatus: 'none', price: null }, null],
  ['a declined quote', { priceStatus: 'declined' }, null],
  ['an agreed price', { status: 'scheduled', priceStatus: 'accepted' }, '40.00'],
  [
    'a declined revision',
    { status: 'in_progress', priceStatus: 'accepted', revisedPrice: null },
    '40.00',
  ],
])('the price shown for %s', async (_, overrides, expected) => {
  const store = await opened(details(overrides));

  expect(store.quotedPrice).toBe(expected);
});

test.each<[string, Partial<RequestDetails>]>([
  ['no quote yet', { priceStatus: 'none', price: null }],
  ['a declined quote', { priceStatus: 'declined' }],
  ['an accepted quote', { status: 'scheduled', priceStatus: 'accepted' }],
  ['a completed job', { status: 'completed', priceStatus: 'accepted' }],
])('%s cannot be answered', async (_, overrides) => {
  const store = await opened(details(overrides));

  expect(store.canRespondToQuote).toBe(false);
});

test.each<[RequestStatus, boolean]>([
  ['pending', true],
  ['scheduled', true],
  ['in_progress', true],
  ['completed', false],
  ['rejected', false],
  ['cancelled', false],
])('a %s job can be cancelled: %s', async (status, expected) => {
  const store = await opened(details({ status }));

  expect(store.canCancel).toBe(expected);
});

test.each<[string, RequestDetails, string | null]>([
  ['before any visit', quoted, '2026-11-09T10:00:00.000'],
  ['once a visit is booked', scheduled, null],
  ['with no requested start', details({ requestedStart: null }), null],
])('askedFor %s', async (_, job, expected) => {
  const store = await opened(job);

  expect(store.askedFor).toBe(expected);
});

test('askedFor is null before a job loads', () => {
  expect(new JobStore().askedFor).toBeNull();
});

test('isPaid follows paidAt', async () => {
  const unpaid = await opened(details({ status: 'completed', priceStatus: 'accepted' }));
  const paid = await opened(
    details({ status: 'completed', priceStatus: 'accepted', paidAt: '2026-11-09T12:00:00.000' }),
  );

  expect(unpaid.isPaid).toBe(false);
  expect(paid.isPaid).toBe(true);
});

test.each<[RequestStatus, boolean, boolean]>([
  ['completed', false, true],
  ['completed', true, false],
  ['in_progress', false, false],
  ['cancelled', false, false],
])('a %s job, reviewed %s: can review %s', async (status, hasReview, expected) => {
  const store = await opened(details({ status, priceStatus: 'accepted', hasReview }));

  expect(store.canReview).toBe(expected);
});

const booked = `Booked for ${formatDay(visit.scheduledStart)}, ${formatTime(visit.scheduledStart)}.`;

test.each<[string, Partial<RequestDetails>, string | null]>([
  [
    'waiting for a quote',
    { priceStatus: 'none' },
    "Sent to Nour Khalil. They'll reply with a price.",
  ],
  ['a quote to answer', {}, null],
  [
    'a declined quote',
    { priceStatus: 'declined' },
    'You declined the quote. Nour Khalil may send a new price, or you can cancel this request.',
  ],
  ['booked', { status: 'scheduled', priceStatus: 'accepted', visits: [visit] }, booked],
  ['booked, no visit yet', { status: 'scheduled', priceStatus: 'accepted' }, null],
  ['in progress', { status: 'in_progress', priceStatus: 'accepted' }, 'Nour Khalil is on the job.'],
  [
    'between visits',
    { status: 'in_progress', priceStatus: 'accepted', visits: [visit] },
    `Next visit: ${formatDay(visit.scheduledStart)}, ${formatTime(visit.scheduledStart)}.`,
  ],
  [
    'a visit running',
    {
      status: 'in_progress',
      priceStatus: 'accepted',
      visits: [visit, { ...visit, status: 'in_progress' }],
    },
    'Nour Khalil is on the job.',
  ],
  [
    'a new price to answer',
    { status: 'in_progress', priceStatus: 'proposed', revisedPrice: '55.00' },
    null,
  ],
  [
    'completed',
    { status: 'completed', priceStatus: 'accepted' },
    'Job done. How did Nour Khalil do?',
  ],
  [
    'completed and reviewed',
    { status: 'completed', priceStatus: 'accepted', hasReview: true },
    "Thanks. Your review is on Nour Khalil's profile, tied to this job.",
  ],
  ['cancelled', { status: 'cancelled', priceStatus: 'none' }, null],
  ['declined by the provider', { status: 'rejected', priceStatus: 'none' }, null],
])('headline, %s', async (_name, overrides, expected) => {
  const store = await opened(details(overrides));

  expect(store.headline(BEFORE)).toBe(expected);
});

test('a booked visit not started 15 minutes past its start says so, without blaming the provider', async () => {
  const store = await opened(scheduled);
  // 10:14 and 10:15 in Beirut.
  const notYet = new Date(Date.UTC(2026, 10, 9, 8, 14));
  const late = new Date(Date.UTC(2026, 10, 9, 8, 15));

  expect(store.isRunningLate(notYet)).toBe(false);
  expect(store.isRunningLate(late)).toBe(true);
  expect(store.headline(late)).toBe(
    "Nour Khalil hasn't started yet. Call them, propose a new time, or cancel.",
  );
});

test('a visit under way is never late', async () => {
  const store = await opened(
    details({ ...scheduled, status: 'in_progress', visits: [{ ...visit, status: 'in_progress' }] }),
  );
  expect(store.isRunningLate(AFTER)).toBe(false);
  expect(store.isMissed(AFTER)).toBe(false);
});

test('a booked visit whose window ended with no start names it, still without blaming', async () => {
  const store = await opened(scheduled);
  // 10:59 in Beirut; AFTER is 11:00, the window's end.
  expect(store.isMissed(new Date(Date.UTC(2026, 10, 9, 8, 59)))).toBe(false);
  expect(store.isMissed(AFTER)).toBe(true);
  expect(store.isRunningLate(AFTER)).toBe(false);
  expect(store.headline(AFTER)).toBe(
    `The visit on ${bookedWindow(visit)} wasn't started. If Nour Khalil came, ask them to mark it in the app. If not, propose a new time or cancel.`,
  );
});

const doneVisit: RequestVisit = { ...visit, id: 'v-0', status: 'done' };
const runningVisit: RequestVisit = { ...visit, id: 'v-2', status: 'in_progress' };
const onTheWayVisit: RequestVisit = { ...visit, id: 'v-3', status: 'en_route' };

test.each<[string, Partial<RequestDetails>, string | null]>([
  ['no visits', { status: 'scheduled' }, null],
  ['a booked visit', { status: 'scheduled', visits: [visit] }, 'v-1'],
  ['a done visit and a follow-up', { status: 'in_progress', visits: [doneVisit, visit] }, 'v-1'],
  ['a running visit first', { status: 'in_progress', visits: [runningVisit, visit] }, 'v-2'],
  ['a visit on the way', { status: 'scheduled', visits: [onTheWayVisit] }, 'v-3'],
  ['every visit done', { status: 'in_progress', visits: [doneVisit] }, null],
  ['a completed job', { status: 'completed', visits: [doneVisit] }, null],
  ['a cancelled job, its visit still open', { status: 'cancelled', visits: [visit] }, null],
])('nextVisit, %s', async (_name, overrides, expected) => {
  const store = await opened(details({ priceStatus: 'accepted', ...overrides }));

  expect(store.nextVisit?.id ?? null).toBe(expected);
});

test('nextVisit is null before a job loads', () => {
  expect(new JobStore().nextVisit).toBeNull();
});

test('accept shows what the refetch returns, not the action response', async () => {
  const store = await opened();
  acceptQuoteMock.mockResolvedValue(actionResponse({ status: 'scheduled', price: '99.00' }));
  getRequestMock.mockResolvedValueOnce({ request: scheduled });

  await store.acceptQuote();

  expect(acceptQuoteMock).toHaveBeenCalledWith('r-1');
  expect(getRequestMock).toHaveBeenCalledTimes(2);
  expect(store.job).toEqual(scheduled);
  expect(store.actionError).toBeNull();
  expect(store.actionInFlight).toBeNull();
  expect(jobTimelineStore.reloadFor).toHaveBeenCalledWith('r-1');
});

test('an accepted first quote is a booking, for the success sheet, only once the server took it', async () => {
  const store = await opened();
  const answer = deferred<RequestActionResponse>();
  acceptQuoteMock.mockReturnValue(answer.promise);
  getRequestMock.mockResolvedValueOnce({ request: scheduled });

  const accepting = store.acceptQuote();
  expect(store.accepted).toBeNull();
  answer.resolve(actionResponse({ status: 'scheduled' }));
  await accepting;

  expect(store.accepted).toBe('booked');
  store.dismissAccepted();
  expect(store.accepted).toBeNull();
});

test('an accepted revised quote agrees a new price', async () => {
  const revised = details({
    status: 'in_progress',
    priceStatus: 'proposed',
    revisedPrice: '65.00',
  });
  const store = await opened(revised);
  acceptQuoteMock.mockResolvedValue(actionResponse({ status: 'in_progress' }));
  getRequestMock.mockResolvedValueOnce({
    request: { ...revised, priceStatus: 'accepted', price: '65.00', revisedPrice: null },
  });

  await store.acceptQuote();

  expect(store.accepted).toBe('newPrice');
});

test('a refused accept opens no success sheet', async () => {
  const store = await opened();
  acceptQuoteMock.mockRejectedValue(new ApiError(409, 'CONFLICT', 'That time overlaps'));

  await store.acceptQuote();

  expect(store.accepted).toBeNull();
});

test('nothing changes on screen until the server answers', async () => {
  const store = await opened();
  const answer = deferred<RequestActionResponse>();
  acceptQuoteMock.mockReturnValue(answer.promise);
  getRequestMock.mockResolvedValueOnce({ request: scheduled });

  const accepting = store.acceptQuote();

  expect(store.actionInFlight).toBe('accept');
  expect(store.job).toEqual(quoted);
  answer.resolve(actionResponse({ status: 'scheduled' }));
  await accepting;
  expect(store.job).toEqual(scheduled);
});

test('a second tap while an action is in flight sends nothing', async () => {
  const store = await opened();
  acceptQuoteMock.mockReturnValue(deferred<RequestActionResponse>().promise);

  void store.acceptQuote();
  await store.declineQuote();

  expect(acceptQuoteMock).toHaveBeenCalledTimes(1);
  expect(declineQuoteMock).not.toHaveBeenCalled();
});

test("a plain CONFLICT on accept is a slot taken, whatever the phone's clock reads", async () => {
  const store = await opened();
  acceptQuoteMock.mockRejectedValue(
    new ApiError(409, 'CONFLICT', 'That time overlaps another booking with this provider.'),
  );

  await store.acceptQuote();

  expect(store.actionError).toBe(SLOT_TAKEN_MESSAGE);
  expect(store.slotTaken).toBe(true);
  expect(store.retimeMessage(AFTER)).toBe(SLOT_TAKEN_MESSAGE);
  expect(acceptQuoteMock).toHaveBeenCalledTimes(1);
});

test("the server's passed-time code says so whatever the phone's clock reads", async () => {
  const store = await opened();
  acceptQuoteMock.mockRejectedValue(
    new ApiError(409, 'REQUESTED_START_PASSED', 'The requested start time has passed'),
  );

  await store.acceptQuote();

  expect(store.actionError).toBe(REQUESTED_TIME_PASSED_MESSAGE);
  expect(store.slotTaken).toBe(true);
  expect(store.otherActionError).toBeNull();
  expect(acceptQuoteMock).toHaveBeenCalledTimes(1);
});

test.each<[string, RequestDetails, Date, string | null]>([
  ['a first quote whose time passed', quoted, AFTER, REQUESTED_TIME_PASSED_MESSAGE],
  ['a first quote whose time is ahead', quoted, BEFORE, null],
  ['a request with no requested time', details({ requestedStart: null }), AFTER, null],
  [
    'a revised quote mid-job',
    details({ status: 'in_progress', revisedPrice: '60.00', visits: [visit] }),
    AFTER,
    null,
  ],
])('retimeMessage before any accept: %s', async (_name, job, now, expected) => {
  const store = await opened(job);

  expect(store.retimeMessage(now)).toBe(expected);
});

test.each<[string, RequestDetails, Date, string | null]>([
  [
    'no quote yet, its time passed',
    details({ priceStatus: 'none', price: null }),
    AFTER,
    'The time you asked for has passed. Pick a new time so Nour Khalil can quote for it.',
  ],
  [
    'a declined quote, its time passed',
    details({ priceStatus: 'declined' }),
    AFTER,
    'The time you asked for has passed. Pick a new time so Nour Khalil can quote for it.',
  ],
  ['no quote yet, its time ahead', details({ priceStatus: 'none', price: null }), BEFORE, null],
  ['a quote waiting (the quote card says it)', quoted, AFTER, null],
])('pendingTimeNotice: %s', async (_name, job, now, expected) => {
  const store = await opened(job);

  expect(store.pendingTimeNotice(now)).toBe(expected);
});

test('a slot taken on accept says so and refetches, without retrying', async () => {
  const store = await opened();
  acceptQuoteMock.mockRejectedValue(
    new ApiError(
      409,
      'CONFLICT',
      'That time overlaps another booking with this provider. Please choose another time.',
    ),
  );

  await store.acceptQuote();

  expect(store.actionError).toBe(SLOT_TAKEN_MESSAGE);
  expect(store.slotTaken).toBe(true);
  expect(store.retimeMessage(BEFORE)).toBe(SLOT_TAKEN_MESSAGE);
  expect(store.otherActionError).toBeNull();
  expect(acceptQuoteMock).toHaveBeenCalledTimes(1);
  expect(getRequestMock).toHaveBeenCalledTimes(2);
  expect(store.actionInFlight).toBeNull();
});

test('isOpen is true only for the job the store holds', async () => {
  const store = await opened();

  expect(store.isOpen('r-1')).toBe(true);
  expect(store.isOpen('r-2')).toBe(false);
  expect(store.isOpen(null)).toBe(false);
  expect(new JobStore().isOpen(null)).toBe(false);
});

test('jobFor and viewState follow the job the store holds', async () => {
  const fresh = new JobStore();
  expect(fresh.viewState(null)).toBe(DETAIL_STATE.MISSING);
  expect(fresh.viewState('r-1')).toBe(DETAIL_STATE.LOADING);

  const store = await opened();
  expect(store.jobFor('r-1')).toEqual(quoted);
  expect(store.viewState('r-1')).toBe(DETAIL_STATE.READY);
  expect(store.jobFor('r-2')).toBeNull();
  expect(store.viewState('r-2')).toBe(DETAIL_STATE.LOADING);
});

test('a failed load with no job is an error only for its own id', async () => {
  getRequestMock.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  const store = new JobStore();

  await store.open('r-9');

  expect(store.viewState('r-9')).toBe(DETAIL_STATE.ERROR);
  expect(store.viewState('r-1')).toBe(DETAIL_STATE.LOADING);
});

test('the busy flags name only the action in flight', async () => {
  const idle = await opened();
  expect([idle.isBusy, idle.isCancelling, idle.isRetiming]).toEqual([false, false, false]);

  const cancelling = await opened();
  cancelRequestMock.mockReturnValue(deferred<RequestActionResponse>().promise);
  cancelling.cancelChoice.form.select('changed_plans');
  void cancelling.cancel();
  expect([cancelling.isBusy, cancelling.isCancelling, cancelling.isRetiming]).toEqual([
    true,
    true,
    false,
  ]);

  const retiming = await opened();
  changeRequestedStartMock.mockReturnValue(deferred<RequestActionResponse>().promise);
  void retiming.changeRequestedStart('2026-11-10T14:30:00.000');
  expect([retiming.isBusy, retiming.isCancelling, retiming.isRetiming]).toEqual([
    true,
    false,
    true,
  ]);

  const accepting = await opened();
  acceptQuoteMock.mockReturnValue(deferred<RequestActionResponse>().promise);
  void accepting.acceptQuote();
  expect([accepting.isBusy, accepting.isCancelling, accepting.isRetiming]).toEqual([
    true,
    false,
    false,
  ]);
});

test('the busy flags clear once the action is answered', async () => {
  const store = await opened();
  cancelRequestMock.mockResolvedValue({ request: quoted });
  getRequestMock.mockResolvedValue({ request: quoted });

  store.cancelChoice.form.select('changed_plans');
  await store.cancel();

  expect([store.isBusy, store.isCancelling]).toEqual([false, false]);
});

test('quoteBusy names an accept or decline in flight, never a cancel', async () => {
  const accepting = await opened();
  acceptQuoteMock.mockReturnValue(deferred<RequestActionResponse>().promise);
  void accepting.acceptQuote();
  expect(accepting.quoteBusy).toBe('accept');

  const cancelling = await opened();
  cancelRequestMock.mockReturnValue(deferred<RequestActionResponse>().promise);
  cancelling.cancelChoice.form.select('changed_plans');
  void cancelling.cancel();
  expect(cancelling.actionInFlight).toBe('cancel');
  expect(cancelling.quoteBusy).toBeNull();
});

async function slotTakenStore(): Promise<JobStore> {
  const store = await opened();
  acceptQuoteMock.mockRejectedValueOnce(new ApiError(409, 'CONFLICT', 'Overlaps another booking'));
  await store.acceptQuote();
  return store;
}

test('coming back to the job clears the slot-taken state', async () => {
  const store = await slotTakenStore();

  await store.open('r-1');

  expect(store.slotTaken).toBe(false);
  expect(store.actionError).toBeNull();
});

test("a new time sends the slot's start unchanged, then refetches", async () => {
  const store = await slotTakenStore();
  changeRequestedStartMock.mockResolvedValue(actionResponse());

  await expect(store.changeRequestedStart('2026-11-10T14:30:00.000')).resolves.toBe(true);

  expect(changeRequestedStartMock).toHaveBeenCalledWith('r-1', {
    requestedStart: '2026-11-10T14:30:00.000',
  });
  expect(getRequestMock).toHaveBeenCalledTimes(3);
  expect(store.slotTaken).toBe(false);
  expect(store.actionError).toBeNull();
  expect(store.actionInFlight).toBeNull();
});

test.each([
  [
    new ApiError(409, 'CONFLICT', 'The requested start can only change before a quote is accepted'),
    TIME_NOT_CHANGED_MESSAGE,
  ],
  [
    new ApiError(409, 'CONFLICT', 'Request was changed by another action; reload it and try again'),
    TIME_NOT_CHANGED_MESSAGE,
  ],
  [
    new ApiError(409, 'SLOT_HELD', 'Held by another quote'),
    'This time was just taken. Go back and choose another time.',
  ],
  [
    new ApiError(409, 'CUSTOMER_TIME_CONFLICT', 'Your own booking overlaps', { requestId: 'r-2' }),
    'You already have a booking at this time.',
  ],
  [
    new ApiError(400, 'VALIDATION_FAILED', 'requestedStart must be in the future'),
    TIME_REFUSED_MESSAGE,
  ],
])('a refused new time says why, without retrying (%#)', async (err, message) => {
  const store = await slotTakenStore();
  changeRequestedStartMock.mockRejectedValue(err);

  await expect(store.changeRequestedStart('2026-11-10T14:30:00.000')).resolves.toBe(false);

  expect(store.otherActionError).toBe(message);
  expect(store.retimeMessage(BEFORE)).toBeNull();
  expect(store.slotTaken).toBe(false);
  expect(changeRequestedStartMock).toHaveBeenCalledTimes(1);
});

test('the visit at a new time keeps the job length, or the default of 60', async () => {
  expect((await opened()).visitMinutes).toBe(60);
  expect((await opened(details({ estimatedDurationMinutes: 120 }))).visitMinutes).toBe(120);
  expect((await opened(details({ estimatedDurationMinutes: null }))).visitMinutes).toBe(60);
});

test('a stale move says the job changed and shows the latest', async () => {
  const store = await opened();
  acceptQuoteMock.mockRejectedValue(
    new ApiError(409, 'INVALID_TRANSITION', "Cannot move quote from 'none' to 'accepted'"),
  );
  getRequestMock.mockResolvedValueOnce({ request: scheduled });

  await store.acceptQuote();

  expect(store.actionError).toBe(JOB_CHANGED_MESSAGE);
  expect(store.job).toEqual(scheduled);
});

test('a conflict on decline or cancel says the job changed', async () => {
  const store = await opened();
  const changed = new ApiError(409, 'CONFLICT', 'Request was changed by another action');
  declineQuoteMock.mockRejectedValue(changed);
  cancelRequestMock.mockRejectedValue(changed);

  await store.declineQuote();
  expect(store.actionError).toBe(JOB_CHANGED_MESSAGE);
  store.cancelChoice.form.select('changed_plans');
  await store.cancel();
  expect(store.actionError).toBe(JOB_CHANGED_MESSAGE);
});

test('any other action failure shows its message and still refetches', async () => {
  const store = await opened();
  cancelRequestMock.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));

  store.cancelChoice.form.select('changed_plans');
  await store.cancel();

  expect(store.actionError).toBe('Could not reach');
  expect(getRequestMock).toHaveBeenCalledTimes(2);
});

test('the next action clears the last action error', async () => {
  const store = await opened();
  declineQuoteMock.mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  await store.declineQuote();
  declineQuoteMock.mockResolvedValue(actionResponse({ priceStatus: 'declined' }));

  await store.declineQuote();

  expect(store.actionError).toBeNull();
});

test("call opens the dialer with the provider's number", async () => {
  const store = await opened();
  openDialerMock.mockResolvedValue(undefined);

  await store.call();

  expect(openDialerMock).toHaveBeenCalledWith('+961 3 555 012');
  expect(store.callError).toBeNull();
});

test('a dialer that fails shows the number to dial by hand', async () => {
  const store = await opened();
  openDialerMock.mockRejectedValue(new Error('No app can dial'));

  await store.call();

  expect(store.callError).toBe("Couldn't open your phone app. The number is +961 3 555 012.");
});

const running: RequestVisit = { ...visit, id: 'v-0', status: 'in_progress' };

test.each([
  ['a scheduled job', scheduled, true],
  ['a pending job', quoted, false],
  ['a visit under way', details({ status: 'in_progress', visits: [running] }), false],
  [
    'a follow-up after a finished visit',
    details({ status: 'in_progress', visits: [{ ...running, status: 'done' }, visit] }),
    true,
  ],
  ['a completed job', details({ status: 'completed', visits: [visit] }), false],
])('canAddToCalendar, %s', async (_name, job, expected) => {
  const store = await opened(job);

  expect(store.canAddToCalendar).toBe(expected);
});

test("addToCalendar hands over the next visit, unchanged, with the provider's name", async () => {
  const store = await opened(scheduled);
  addVisitToCalendarMock.mockResolvedValue(undefined);

  await store.addToCalendar();

  expect(addVisitToCalendarMock).toHaveBeenCalledWith({
    title: 'Fixify: Electrician, Nour Khalil',
    start: '2026-11-09T10:00:00.000',
    end: '2026-11-09T11:00:00.000',
    location: 'Hamra, Bliss St',
    notes: 'Kitchen socket sparks',
  });
  expect(store.calendarError).toBeNull();
});

test('addToCalendar does nothing without a visit to add', async () => {
  const store = await opened(quoted);

  await store.addToCalendar();

  expect(addVisitToCalendarMock).not.toHaveBeenCalled();
});

test('a calendar that fails to open says so until the job reloads', async () => {
  const store = await opened(scheduled);
  addVisitToCalendarMock.mockRejectedValue(new Error('No calendar app'));

  await store.addToCalendar();
  expect(store.calendarError).toBe("Couldn't open your calendar.");

  getRequestMock.mockResolvedValueOnce({ request: scheduled });
  await store.refresh();
  expect(store.calendarError).toBeNull();
});

test('sign-out clears a calendar error', async () => {
  getRequestMock.mockResolvedValueOnce({ request: scheduled });
  await jobStore.open('r-1');
  addVisitToCalendarMock.mockRejectedValue(new Error('No calendar app'));
  await jobStore.addToCalendar();

  signOut();

  expect(jobStore.calendarError).toBeNull();
});

test('sign-out during an action drops its result', async () => {
  getRequestMock.mockResolvedValueOnce({ request: quoted });
  await jobStore.open('r-1');
  const answer = deferred<RequestActionResponse>();
  acceptQuoteMock.mockReturnValue(answer.promise);
  const accepting = jobStore.acceptQuote();

  signOut();
  answer.resolve(actionResponse({ status: 'scheduled' }));
  await accepting;

  expect(getRequestMock).toHaveBeenCalledTimes(1);
  expect(jobStore.jobId).toBeNull();
  expect(jobStore.job).toBeNull();
  expect(jobStore.actionInFlight).toBeNull();
});

const NEW_START = '2026-11-10T14:00:00.000';
// 13:00 and 14:01 in Beirut (UTC+2 in November).
const BEFORE_NEW_START = new Date(Date.UTC(2026, 10, 10, 11, 0));
const AFTER_NEW_START = new Date(Date.UTC(2026, 10, 10, 12, 1));
const byProvider = details({
  ...scheduled,
  visits: [{ ...visit, proposedStart: NEW_START, proposedBy: 'provider' }],
});
const byCustomer = details({
  ...scheduled,
  visits: [{ ...visit, proposedStart: NEW_START, proposedBy: 'customer' }],
});

test('cancelling a booked job offers a new time only while the visit can move', async () => {
  expect((await opened(scheduled)).cancelPrompt()?.offersNewTime).toBe(true);
  expect((await opened(byProvider)).cancelPrompt()?.offersNewTime).toBe(false);
  expect((await opened(quoted)).cancelPrompt()?.offersNewTime).toBe(false);
});

test("the provider's new time waits on the customer, and leads the next step", async () => {
  const store = await opened(byProvider);

  expect(store.proposal).toEqual({ start: NEW_START, isMine: false });
  expect(store.proposalWaitsOnYou).toBe(true);
  expect(store.canProposeTime).toBe(false);
  expect(store.nextStepTone).toBe('action');
  expect(store.proposalExpired(BEFORE_NEW_START)).toBe(false);
  expect(store.headline(BEFORE_NEW_START)).toBe(
    `Nour Khalil proposed a new time: ${formatDay(NEW_START)}, ${formatTime(NEW_START)}.`,
  );
});

test("the provider's new time, once passed, still waits on the customer to keep the current one", async () => {
  const store = await opened(byProvider);

  expect(store.proposalExpired(AFTER_NEW_START)).toBe(true);
  expect(store.proposalWaitsOnYou).toBe(true);
  expect(store.nextStepTone).toBe('action');
  expect(store.headline(AFTER_NEW_START)).toBe('The time Nour Khalil proposed has passed.');
});

test("the customer's own new time, once passed, is theirs to withdraw", async () => {
  const store = await opened(byCustomer);

  expect(store.proposalExpired(AFTER_NEW_START)).toBe(true);
  expect(store.canProposeTime).toBe(false);
  expect(store.headline(AFTER_NEW_START)).toBe('The time you proposed has passed.');
});

test('with no proposal, nothing has expired', async () => {
  const store = await opened(scheduled);
  expect(store.proposalExpired(AFTER_NEW_START)).toBe(false);
});

test("the customer's own new time waits on the provider", async () => {
  const store = await opened(byCustomer);

  expect(store.proposal).toEqual({ start: NEW_START, isMine: true });
  expect(store.proposalWaitsOnYou).toBe(false);
  expect(store.nextStepTone).toBe('default');
  expect(store.headline(BEFORE_NEW_START)).toBe(
    `You proposed ${formatDay(NEW_START)}, ${formatTime(NEW_START)}. Waiting for Nour Khalil to answer.`,
  );
});

test.each<[string, RequestDetails, boolean]>([
  ['a booked visit', scheduled, true],
  ['a pending job', quoted, false],
  [
    'a visit under way',
    details({ ...scheduled, status: 'in_progress', visits: [{ ...visit, status: 'in_progress' }] }),
    false,
  ],
  ['a cancelled job', details({ ...scheduled, status: 'cancelled' }), false],
])('a new time can be proposed for %s: %p', async (_name, job, expected) => {
  const store = await opened(job);
  expect(store.canProposeTime).toBe(expected);
  expect(store.visitLength).toBe(expected ? 60 : null);
});

test("accepting the provider's time sends the job and visit, then shows the refetch", async () => {
  const store = await opened(byProvider);
  acceptVisitTimeMock.mockResolvedValue({ request: { ...byProvider } });
  getRequestMock.mockResolvedValueOnce({ request: scheduled });

  await store.acceptTime();

  expect(acceptVisitTimeMock).toHaveBeenCalledWith('r-1', 'v-1');
  expect(store.job).toEqual(scheduled);
  expect(store.proposal).toBeNull();
  expect(store.timeAnswerBusy).toBeNull();
  expect(jobTimelineStore.reloadFor).toHaveBeenCalledWith('r-1');
});

test('accepting a time on their other booking says so, with the proposal', async () => {
  const store = await opened(byProvider);
  acceptVisitTimeMock.mockRejectedValue(
    new ApiError(409, 'CUSTOMER_TIME_CONFLICT', 'Overlaps your booking', { requestId: 'r-2' }),
  );
  getRequestMock.mockResolvedValueOnce({ request: byProvider });

  await store.acceptTime();

  expect(store.timeError).toBe(OWN_BOOKING_MESSAGE);
  expect(acceptVisitTimeMock).toHaveBeenCalledTimes(1);
});

test('a time taken or passed on accept shows with the proposal, not elsewhere', async () => {
  const store = await opened(byProvider);
  acceptVisitTimeMock.mockRejectedValue(
    new ApiError(409, 'CONFLICT', 'The proposed time has passed; decline it or propose a new one'),
  );
  getRequestMock.mockResolvedValueOnce({ request: byProvider });

  await store.acceptTime();

  expect(store.timeError).toBe(TIME_TAKEN_MESSAGE);
  expect(store.otherActionError).toBeNull();
  expect(store.retimeMessage(BEFORE)).toBeNull();
  expect(getRequestMock).toHaveBeenCalledTimes(2);
});

test('an answer the other side overtook says the job changed', async () => {
  const store = await opened(byProvider);
  declineVisitTimeMock.mockRejectedValue(
    new ApiError(
      403,
      'FORBIDDEN',
      'You proposed this time; the other party accepts or declines it',
    ),
  );

  await store.declineTime();

  expect(declineVisitTimeMock).toHaveBeenCalledWith('r-1', 'v-1');
  expect(store.timeError).toBe(JOB_CHANGED_MESSAGE);
});

test('only the proposer withdraws, and only the other side answers', async () => {
  const mine = await opened(byCustomer);
  await mine.acceptTime();
  await mine.declineTime();
  expect(acceptVisitTimeMock).not.toHaveBeenCalled();
  expect(declineVisitTimeMock).not.toHaveBeenCalled();
  await mine.withdrawTime();
  expect(withdrawVisitTimeMock).toHaveBeenCalledWith('r-1', 'v-1');

  const theirs = await opened(byProvider);
  await theirs.withdrawTime();
  expect(withdrawVisitTimeMock).toHaveBeenCalledTimes(1);
});

const diagnosis = {
  observations: ['Scorch marks round the left pin.'],
  title: 'Worn socket contacts',
  confidence: 'medium',
  missingInfo: null,
  category: 'Electrician',
  categoryId: 1,
  serviceType: 'repair',
  durationMinutes: 60,
  explanation: 'Scorch marks round the left pin.',
  isUrgent: true,
  safetyNote: 'Switch off the circuit until it is fixed.',
  suggestedParts: [],
} as const satisfies IssueCard['diagnosis'];

const fromSession = brief({
  aiStatus: 'done',
  diagnosis,
  messages: [
    {
      id: 1,
      sender: 'customer',
      body: 'The socket sparks',
      createdAt: '2026-11-06T09:00:00.000',
      photos: [
        { id: 7, url: '/intake-sessions/s-1/photos/7' },
        { id: 8, url: '/intake-sessions/s-1/photos/8' },
      ],
    },
    {
      id: 2,
      sender: 'ai',
      body: 'Likely worn contacts.',
      createdAt: '2026-11-06T09:00:20.000',
      photos: [],
    },
    {
      id: 3,
      sender: 'customer',
      body: 'Here it is again',
      createdAt: '2026-11-06T09:01:00.000',
      photos: [{ id: 9, url: '/intake-sessions/s-1/photos/9' }],
    },
  ],
});

test("the job loads with its brief: the customer's photos in order, and the diagnosis", async () => {
  getIssueCardMock.mockResolvedValueOnce({ issueCard: fromSession });
  const store = await opened();

  expect(getIssueCardMock).toHaveBeenCalledWith('r-1');
  expect(store.photos.map(({ id }) => id)).toEqual([7, 8, 9]);
  expect(store.diagnosis).toEqual(diagnosis);
  expect(store.isLateDiagnosis).toBe(false);
});

test("what the AI noticed points into the customer's photos", async () => {
  const box: [number, number, number, number] = [100, 200, 600, 700];
  getIssueCardMock.mockResolvedValueOnce({
    issueCard: {
      ...fromSession,
      diagnosis: { ...diagnosis, observationPhotos: [{ photoId: 9, box }] },
    },
  });
  const store = await opened();

  expect(store.observations).toEqual([
    { text: diagnosis.observations[0], spot: { photo: store.photos[2], box } },
  ]);
});

test("the customer's messages leave out the AI's", async () => {
  getIssueCardMock.mockResolvedValueOnce({ issueCard: fromSession });
  const store = await opened();

  expect(store.customerMessages.map(({ id }) => id)).toEqual([1, 3]);
});

test('a message with a voice note gets a player; one without gets none', async () => {
  const [first, ai, third] = fromSession.messages;
  const voiceOnly = {
    ...third,
    body: null,
    audio: { url: '/intake-sessions/s-1/messages/3/audio', seconds: 12 },
  };
  getIssueCardMock.mockResolvedValueOnce({
    issueCard: { ...fromSession, messages: [first, ai, voiceOnly] },
  });
  const store = await opened();

  expect(store.voiceNoteFor(store.customerMessages[0])).toBeNull();
  expect(store.voiceNoteFor(store.customerMessages[1])).toMatchObject({
    state: 'idle',
    label: '0:12',
  });
});

test('a job booked from a search has no photos and no diagnosis', async () => {
  const store = await opened();

  expect(store.customerMessages).toEqual([]);
  expect(store.photos).toEqual([]);
  expect(store.diagnosis).toBeNull();
  expect(store.isLateDiagnosis).toBe(false);
});

test('a diagnosis that finished after booking is late', async () => {
  getIssueCardMock.mockResolvedValueOnce({ issueCard: { ...fromSession, isLate: true } });
  const store = await opened();

  expect(store.isLateDiagnosis).toBe(true);
});

test('a malformed brief becomes the error, and nothing shows', async () => {
  getIssueCardMock.mockResolvedValueOnce({
    issueCard: { ...fromSession, aiStatus: 'thinking' as IssueCard['aiStatus'] },
  });
  getRequestMock.mockResolvedValueOnce({ request: quoted });
  const store = new JobStore();

  await store.open('r-1');

  expect(store.job).toBeNull();
  expect(store.brief).toBeNull();
  expect(store.error).toBe(GENERIC_MESSAGE);
});

test('a failed brief fails the load, so the job never shows without it', async () => {
  getIssueCardMock.mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));
  getRequestMock.mockResolvedValueOnce({ request: quoted });
  const store = new JobStore();

  await store.open('r-1');

  expect(store.job).toBeNull();
  expect(store.error).toBe('Could not reach');
});

test('an older brief never overwrites a newer one', async () => {
  const store = await opened();
  const slow = deferred<IssueCardResponse>();
  getIssueCardMock.mockReturnValueOnce(slow.promise);
  const first = store.refresh();
  getIssueCardMock.mockResolvedValueOnce({ issueCard: fromSession });
  await store.refresh();

  slow.resolve({ issueCard: brief() });
  await first;

  expect(store.photos).toHaveLength(3);
});

test("another job drops the last one's brief", async () => {
  getIssueCardMock.mockResolvedValueOnce({ issueCard: fromSession });
  const store = await opened();
  getRequestMock.mockReturnValueOnce(deferred<RequestDetailsResponse>().promise);

  void store.open('r-2');

  expect(store.brief).toBeNull();
  expect(store.photos).toEqual([]);
});

const expiredEvent = {
  id: 'e-1',
  type: 'request_expired',
  at: '2026-11-10T10:00:00.000',
  actor: null,
  details: null,
};

test.each<[string, string | null, string]>([
  ['its expiry in the timeline', 'r-1', 'Expired'],
  ["another job's timeline", 'r-2', 'Cancelled'],
])('a cancelled job with %s', async (_name, timelineJobId, label) => {
  getRequestMock.mockResolvedValue({ request: details({ status: 'cancelled' }) });
  Object.assign(jobTimelineStore, { jobId: timelineJobId, entries: [expiredEvent] });
  const store = new JobStore();

  await store.open('r-1');

  expect(store.statusView?.label).toBe(label);
});

const returnOf = { requestId: 'r-0', price: '110.00', completedAt: '2026-11-08T15:30:00.000' };
const declinedReturn = details({ status: 'rejected', returnOfRequestId: 'r-0', returnOf });
const rejectedEvent = {
  id: 'e-2',
  type: 'request_rejected',
  at: '2026-11-08T18:00:00.000',
  actor: 'provider' as const,
  details: { reason: 'not_related_to_my_work' },
};

test('a return visit links to the job it is for, with its price', async () => {
  const store = await opened(details({ returnOfRequestId: 'r-0', returnOf }));

  expect(store.returnVisitRow).toEqual({
    requestId: 'r-0',
    title: `Return visit for your Electrician job of ${formatDay(returnOf.completedAt)}`,
    supporting: 'Original price $110.00',
  });
});

test('a normal request has no return link', async () => {
  const store = await opened(details());

  expect(store.returnVisitRow).toBeNull();
});

test('a malformed return link is a load error, not a raw value', async () => {
  getRequestMock.mockResolvedValue({
    request: details({ returnOfRequestId: 'r-0', returnOf: { ...returnOf, price: '110' } }),
  });
  const store = new JobStore();

  await store.open('r-1');

  expect(store.job).toBeNull();
  expect(store.error).not.toBeNull();
});

test.each<[string, string | null, string]>([
  [
    'its reason in the timeline',
    'r-1',
    'Nour Khalil declined the return visit: not about the earlier job.',
  ],
  ["another job's timeline", 'r-2', 'Nour Khalil declined the return visit.'],
])('a declined return visit with %s', async (_name, timelineJobId, expected) => {
  Object.assign(jobTimelineStore, { jobId: timelineJobId, entries: [rejectedEvent] });
  const store = await opened(declinedReturn);

  expect(store.headline(BEFORE)).toBe(expected);
});

test.each<[string, RequestStatus, string | null, boolean]>([
  ['a cancelled job from an intake', 'cancelled', 'session-1', true],
  ['a cancelled job booked from a profile', 'cancelled', null, false],
  ['a pending job from an intake', 'pending', 'session-1', false],
])('describe again, %s', async (_name, status, intakeSessionId, expected) => {
  getRequestMock.mockResolvedValue({ request: details({ status, intakeSessionId }) });
  const store = new JobStore();

  await store.open('r-1');

  expect(store.canDescribeAgain).toBe(expected);
});

// The visit is 9 Nov 10:00–11:00 in Beirut; its window closes at 07:00.
const inWindow = details({
  status: 'scheduled',
  priceStatus: 'accepted',
  visits: [visit],
  cancelWindow: { closesAt: '2026-11-09T07:00:00.000', reopensAt: '2026-11-09T11:00:00.000' },
});
const BEFORE_WINDOW = new Date(Date.UTC(2026, 10, 8, 12, 0));
const INSIDE_WINDOW = new Date(Date.UTC(2026, 10, 9, 6, 0));

test('nothing is sent until a reason is picked', async () => {
  const store = await opened(inWindow);

  expect(await store.cancel()).toBe(false);

  expect(cancelRequestMock).not.toHaveBeenCalled();
  expect(store.cancelChoice.form.reasonError).toBe(PICK_REASON_MESSAGE);
});

test('a cancel sends the reason and the trimmed note', async () => {
  const store = await opened(inWindow);
  cancelRequestMock.mockResolvedValue(actionResponse({ status: 'cancelled' }));
  store.cancelChoice.form.select('other');
  store.cancelChoice.form.setNote('  Water is off in the building ');

  expect(await store.cancel()).toBe(true);

  expect(cancelRequestMock).toHaveBeenCalledWith('r-1', {
    reason: 'other',
    note: 'Water is off in the building',
  });
});

test('a cancel refused inside the window says so and shows the latest, without retrying', async () => {
  const store = await opened(inWindow);
  cancelRequestMock.mockRejectedValue(
    new ApiError(409, 'CANCEL_WINDOW_CLOSED', 'Too close', {
      closesAt: '2026-11-09T07:00:00.000',
      reopensAt: '2026-11-09T11:00:00.000',
    }),
  );
  store.cancelChoice.form.select('changed_plans');

  expect(await store.cancel()).toBe(false);

  expect(store.actionError).toBe(CANCEL_WINDOW_CLOSED_MESSAGE);
  expect(cancelRequestMock).toHaveBeenCalledTimes(1);
  expect(getRequestMock).toHaveBeenCalledTimes(2);
});

test('inside the window only Other is offered, and no new time, nor in the cancel confirm', async () => {
  const store = await opened(inWindow);

  expect(store.cancelChoice.state(BEFORE_WINDOW)).toBe('freeUntil');
  expect(store.cancelChoice.reasons(BEFORE_WINDOW)).toHaveLength(4);
  expect(store.canProposeTimeNow(BEFORE_WINDOW)).toBe(true);
  expect(store.cancelPrompt(BEFORE_WINDOW)?.offersNewTime).toBe(true);

  expect(store.cancelChoice.state(INSIDE_WINDOW)).toBe('closed');
  expect(store.cancelChoice.reasons(INSIDE_WINDOW)).toEqual(['other']);
  expect(store.canProposeTimeNow(INSIDE_WINDOW)).toBe(false);
  expect(store.cancelPrompt(INSIDE_WINDOW)?.offersNewTime).toBe(false);
});

test('the Cancel screen stays disabled once the server took the cancel, and opens fresh', async () => {
  const store = await opened(inWindow);
  cancelRequestMock.mockResolvedValue(actionResponse({ status: 'cancelled' }));
  store.cancelChoice.open();
  store.cancelChoice.form.select('changed_plans');

  await store.cancel();

  expect(store.cancelChoice.submit.isSubmitting).toBe(true);
  store.cancelChoice.open();
  expect([store.cancelChoice.submit.isSubmitting, store.cancelChoice.form.reason]).toEqual([
    false,
    null,
  ]);
});

test('a refused cancel re-enables the screen and shows only there', async () => {
  const store = await opened(inWindow);
  cancelRequestMock.mockRejectedValue(new ApiError(409, 'CANCEL_WINDOW_CLOSED', 'Too close'));
  store.cancelChoice.form.select('changed_plans');

  await store.cancel();

  expect(store.cancelChoice.submit.isSubmitting).toBe(false);
  expect(store.cancelError).toBe(CANCEL_WINDOW_CLOSED_MESSAGE);
});

test('another job starts its cancel from no reason', async () => {
  const store = await opened(inWindow);
  store.cancelChoice.form.select('other');
  getRequestMock.mockResolvedValueOnce({ request: { ...inWindow, id: 'r-2' } });

  await store.open('r-2');

  expect(store.cancelChoice.form.reason).toBeNull();
});
