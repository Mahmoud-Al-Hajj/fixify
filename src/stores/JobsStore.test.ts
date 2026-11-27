import { beforeEach, expect, jest, test } from '@jest/globals';

import {
  listRequests,
  type ListedRequest,
  type ListRequestsResponse,
  type RequestVisit,
} from '@/api/requests';
import { ApiError } from '@/lib/apiClient';
import { authStore } from '@/stores/AuthStore';

import { JobsStore, jobsStore } from './JobsStore';

jest.mock('@/api/requests', () => ({ listRequests: jest.fn() }));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));

const listRequestsMock = jest.mocked(listRequests);

// Captured before beforeEach resets the mocks: the module registers its
// reset once, when it is first imported.
const signOut = jest.mocked(authStore.onSignOut).mock.calls[0][0];

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

function visit(overrides: Partial<RequestVisit> = {}): RequestVisit {
  return {
    id: 'v-1',
    status: 'scheduled',
    scheduledStart: '2026-11-09T10:00:00.000',
    scheduledEnd: '2026-11-09T11:00:00.000',
    actualStart: null,
    proposedStart: null,
    proposedBy: null,
    ...overrides,
  };
}

function listed(overrides: Partial<ListedRequest> = {}): ListedRequest {
  return {
    id: 'r-1',
    customerId: 'c-1',
    providerId: 'p-1',
    providerPhone: '+961 3 555 012',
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
    status: 'scheduled',
    price: '40.00',
    revisedPrice: null,
    priceStatus: 'accepted',
    paidAt: null,
    createdAt: '2026-11-06T09:12:40.118',
    respondedAt: '2026-11-06T09:30:02.004',
    completedAt: null,
    categoryName: 'Electrician',
    otherPartyName: 'Nour Khalil',
    nextVisit: visit(),
    ...overrides,
  };
}

const scheduled = listed();
const pending = listed({
  id: 'r-2',
  status: 'pending',
  price: null,
  priceStatus: 'none',
  respondedAt: null,
  nextVisit: null,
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
  listRequestsMock.mockResolvedValue({ requests: [scheduled, pending] });
});

test('load asks for the given side and keeps the server order', async () => {
  const store = new JobsStore();

  await store.load('customer');

  expect(listRequestsMock).toHaveBeenCalledWith('customer');
  expect(store.requests).toEqual([scheduled, pending]);
  expect(store.hasLoaded).toBe(true);
  expect(store.isLoading).toBe(false);
  expect(store.error).toBeNull();
});

test('the provider side is loaded with its own role', async () => {
  const store = new JobsStore();

  await store.load('provider');

  expect(listRequestsMock).toHaveBeenCalledWith('provider');
  expect(store.role).toBe('provider');
});

test('hasJobsFor is true only for the side that has loaded', async () => {
  const store = new JobsStore();
  expect(store.hasJobsFor('customer')).toBe(false);

  await store.load('customer');

  expect(store.hasJobsFor('customer')).toBe(true);
  expect(store.hasJobsFor('provider')).toBe(false);
});

test('isEmpty only once a load has come back with no jobs', async () => {
  const store = new JobsStore();
  expect(store.isEmpty).toBe(false);

  listRequestsMock.mockResolvedValue({ requests: [] });
  await store.load('customer');

  expect(store.isEmpty).toBe(true);
});

test('a refetch for the same side keeps the list while it loads', async () => {
  const store = new JobsStore();
  await store.load('customer');
  const next = deferred<ListRequestsResponse>();
  listRequestsMock.mockReturnValueOnce(next.promise);

  const loading = store.load('customer');

  expect(store.isLoading).toBe(true);
  expect(store.requests).toEqual([scheduled, pending]);
  next.resolve({ requests: [pending] });
  await loading;
  expect(store.requests).toEqual([pending]);
});

test("switching side clears the other side's jobs at once", async () => {
  const store = new JobsStore();
  await store.load('customer');
  listRequestsMock.mockReturnValueOnce(deferred<ListRequestsResponse>().promise);

  void store.load('provider');

  expect(store.requests).toEqual([]);
  expect(store.hasLoaded).toBe(false);
});

test('an older response never overwrites a newer one', async () => {
  const store = new JobsStore();
  const first = deferred<ListRequestsResponse>();
  const second = deferred<ListRequestsResponse>();
  listRequestsMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

  const older = store.load('customer');
  const newer = store.load('customer');
  second.resolve({ requests: [pending] });
  await newer;
  first.resolve({ requests: [scheduled] });
  await older;

  expect(store.requests).toEqual([pending]);
  expect(store.isLoading).toBe(false);
});

test('a failed load shows the error and keeps what was there', async () => {
  const store = new JobsStore();
  await store.load('customer');
  listRequestsMock.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'Could not reach'));

  await store.load('customer');

  expect(store.error).toBe('Could not reach');
  expect(store.requests).toEqual([scheduled, pending]);
  expect(store.isLoading).toBe(false);
});

test.each([
  ['an unknown status', { status: 'quoted' }],
  ['an unknown price status', { priceStatus: 'countered' }],
  ['a malformed price', { price: '40' }],
  ['a time with an offset', { createdAt: '2026-11-06T09:12:40.118Z' }],
  [
    'an unknown visit status',
    { nextVisit: visit({ status: 'arrived' as RequestVisit['status'] }) },
  ],
])('%s is an error, never rendered', async (_, overrides) => {
  const store = new JobsStore();
  listRequestsMock.mockResolvedValue({
    requests: [scheduled, { ...pending, ...overrides } as ListedRequest],
  });

  await store.load('customer');

  expect(store.error).toBe(GENERIC_MESSAGE);
  expect(store.requests).toEqual([]);
  expect(store.hasLoaded).toBe(false);
});

test('a visit proposed by either party is well formed', async () => {
  const store = new JobsStore();
  const moving = listed({
    nextVisit: visit({ proposedStart: '2026-11-10T10:00:00.000', proposedBy: 'provider' }),
  });
  listRequestsMock.mockResolvedValue({ requests: [moving] });

  await store.load('customer');

  expect(store.error).toBeNull();
  expect(store.requests).toEqual([moving]);
});

test('the chosen tab holds its group of jobs, in the server order with nothing to sort by', async () => {
  const started = listed({ id: 'r-3', status: 'in_progress' });
  const done = listed({ id: 'r-4', status: 'completed', completedAt: '2026-11-05T12:00:00.000' });
  const refused = listed({ id: 'r-5', status: 'rejected', nextVisit: null });
  const dropped = listed({ id: 'r-6', status: 'cancelled', nextVisit: null });
  listRequestsMock.mockResolvedValue({
    requests: [scheduled, pending, started, done, refused, dropped],
  });
  const store = new JobsStore();

  await store.load('provider');

  expect(store.selectedGroup).toBe('toDo');
  expect(store.selectedJobs).toEqual([pending]);
  store.setSelectedGroup('booked');
  expect(store.selectedJobs).toEqual([started, scheduled]);
  store.setSelectedGroup('past');
  expect(store.selectedJobs).toEqual([done, refused, dropped]);
  expect(store.counts).toEqual({ toDo: 1, waiting: 0, booked: 2 });
});

const quoteSent = listed({
  id: 'r-7',
  status: 'pending',
  priceStatus: 'proposed',
  respondedAt: null,
  nextVisit: null,
});
const quoteDeclined = listed({
  id: 'r-8',
  status: 'pending',
  priceStatus: 'declined',
  respondedAt: null,
  nextVisit: null,
});

test("a provider's sent quote waits on the customer; a declined one is theirs to do", async () => {
  listRequestsMock.mockResolvedValue({ requests: [pending, quoteSent, quoteDeclined] });
  const store = new JobsStore();

  await store.load('provider');

  expect(store.selectedJobs).toEqual([pending, quoteDeclined]);
  store.setSelectedGroup('waiting');
  expect(store.selectedJobs).toEqual([quoteSent]);
  expect(store.counts).toEqual({ toDo: 2, waiting: 1, booked: 0 });
});

test("a customer's quote to review stays in Requests, first", async () => {
  listRequestsMock.mockResolvedValue({ requests: [pending, quoteDeclined, quoteSent] });
  const store = new JobsStore();

  await store.load('customer');

  expect(store.selectedJobs).toEqual([quoteSent, pending, quoteDeclined]);
  expect(store.counts).toEqual({ toDo: 3, waiting: 0, booked: 0 });
});

test("the provider's urgent requests come first, the rest in the server's order", async () => {
  const urgent = listed({ ...pending, id: 'r-9', isUrgent: true });
  listRequestsMock.mockResolvedValue({ requests: [pending, quoteDeclined, urgent] });
  const store = new JobsStore();

  await store.load('provider');

  expect(store.selectedJobs).toEqual([urgent, pending, quoteDeclined]);
});

test('Booked has jobs under way first, then the soonest visit, then none', async () => {
  const later = listed({
    id: 'r-10',
    nextVisit: visit({ scheduledStart: '2026-11-12T09:00:00.000' }),
  });
  const sooner = listed({
    id: 'r-11',
    nextVisit: visit({ scheduledStart: '2026-11-10T16:30:00.000' }),
  });
  const noVisit = listed({ id: 'r-12', nextVisit: null });
  const underWay = listed({
    id: 'r-13',
    status: 'in_progress',
    nextVisit: visit({ scheduledStart: '2026-11-13T08:00:00.000' }),
  });
  listRequestsMock.mockResolvedValue({ requests: [noVisit, later, underWay, sooner] });
  const store = new JobsStore();
  await store.load('customer');

  store.setSelectedGroup('booked');

  expect(store.selectedJobs).toEqual([underWay, sooner, later, noVisit]);
  expect(store.requests).toEqual([noVisit, later, underWay, sooner]);
});

test("a customer's new price to review leads Booked, ahead of jobs under way", async () => {
  const sooner = listed({
    id: 'r-14',
    nextVisit: visit({ scheduledStart: '2026-11-10T16:30:00.000' }),
  });
  const underWay = listed({ id: 'r-15', status: 'in_progress', nextVisit: null });
  const newPrice = listed({
    id: 'r-16',
    status: 'in_progress',
    priceStatus: 'proposed',
    nextVisit: null,
  });
  listRequestsMock.mockResolvedValue({ requests: [sooner, underWay, newPrice] });
  const store = new JobsStore();
  await store.load('customer');

  store.setSelectedGroup('booked');

  expect(store.selectedJobs).toEqual([newPrice, underWay, sooner]);
});

test('up next is the soonest booked visit, in the server order on a tie', async () => {
  const later = listed({
    id: 'r-17',
    nextVisit: visit({ scheduledStart: '2026-11-12T09:00:00.000' }),
  });
  const sooner = listed({
    id: 'r-18',
    nextVisit: visit({ scheduledStart: '2026-11-10T16:30:00.000' }),
  });
  const sameTime = listed({
    id: 'r-19',
    nextVisit: visit({ scheduledStart: '2026-11-10T16:30:00.000' }),
  });
  listRequestsMock.mockResolvedValue({ requests: [pending, later, sooner, sameTime] });
  const store = new JobsStore();

  await store.load('customer');

  expect(store.upNext).toEqual(sooner);
  expect(store.requests).toEqual([pending, later, sooner, sameTime]);
});

test('up next is a job under way before a booked one, and a job that waits on the customer before both', async () => {
  const underWay = listed({ id: 'r-20', status: 'in_progress', nextVisit: null });
  const store = new JobsStore();

  listRequestsMock.mockResolvedValue({ requests: [scheduled, underWay] });
  await store.load('customer');
  expect(store.upNext).toEqual(underWay);

  listRequestsMock.mockResolvedValue({ requests: [scheduled, underWay, quoteSent] });
  await store.load('customer');
  expect(store.upNext).toEqual(quoteSent);
});

test('nothing is up next before a load, or with only waiting and finished jobs', async () => {
  const done = listed({ id: 'r-21', status: 'completed', completedAt: '2026-11-05T12:00:00.000' });
  const dropped = listed({ id: 'r-22', status: 'cancelled', nextVisit: null });
  listRequestsMock.mockResolvedValue({ requests: [pending, quoteDeclined, done, dropped] });
  const store = new JobsStore();
  expect(store.upNext).toBeNull();

  await store.load('customer');

  expect(store.upNext).toBeNull();
});

test('the your-turn count is the jobs that wait on the side looking', async () => {
  const newPrice = listed({ id: 'r-23', status: 'in_progress', priceStatus: 'proposed' });
  listRequestsMock.mockResolvedValue({
    requests: [scheduled, pending, quoteSent, quoteDeclined, newPrice],
  });
  const store = new JobsStore();
  expect(store.yourTurnCount).toBe(0);

  await store.load('customer');
  expect(store.yourTurnCount).toBe(2);

  await store.load('provider');
  expect(store.yourTurnCount).toBe(2);
});

test('a new time from the other side counts, sorts first in Booked and leads up next', async () => {
  const later = listed({
    id: 'r-24',
    nextVisit: visit({
      scheduledStart: '2026-11-12T09:00:00.000',
      proposedStart: '2026-11-13T09:00:00.000',
      proposedBy: 'provider',
    }),
  });
  const sooner = listed({
    id: 'r-25',
    nextVisit: visit({ scheduledStart: '2026-11-10T09:00:00.000' }),
  });
  listRequestsMock.mockResolvedValue({ requests: [sooner, later] });
  const store = new JobsStore();

  await store.load('customer');
  expect(store.yourTurnCount).toBe(1);
  expect(store.upNext).toEqual(later);
  store.setSelectedGroup('booked');
  expect(store.selectedJobs.map(({ id }) => id)).toEqual(['r-24', 'r-25']);

  // The provider proposed it: on their side it waits on the customer.
  await store.load('provider');
  expect(store.yourTurnCount).toBe(0);
  expect(store.upNext).toEqual(sooner);
});

test('the your-turn count is zero after sign-out', async () => {
  listRequestsMock.mockResolvedValue({ requests: [quoteSent] });
  await jobsStore.load('customer');
  expect(jobsStore.yourTurnCount).toBe(1);

  signOut();

  expect(jobsStore.yourTurnCount).toBe(0);
});

test("the visits on a day are the booked and under-way jobs' next visits that day", async () => {
  const today = new Date(2026, 10, 9, 23, 30);
  const underWay = listed({
    id: 'r-30',
    status: 'in_progress',
    nextVisit: visit({ status: 'in_progress', scheduledStart: '2026-11-09T00:00:00.000' }),
  });
  const tomorrow = listed({
    id: 'r-31',
    nextVisit: visit({ scheduledStart: '2026-11-10T00:00:00.000' }),
  });
  const dropped = listed({ id: 'r-32', status: 'cancelled' });
  const unbooked = listed({ id: 'r-33', nextVisit: null });
  listRequestsMock.mockResolvedValue({
    requests: [scheduled, underWay, tomorrow, dropped, unbooked, pending],
  });
  const store = new JobsStore();
  expect(store.visitsOn(today)).toBe(0);

  await store.load('provider');

  expect(store.visitsOn(today)).toBe(2);
  expect(store.visitsOn(new Date(2026, 10, 10))).toBe(1);
  expect(store.visitsOn(new Date(2026, 10, 11))).toBe(0);
});

test("a day's next visit is the job under way, else the soonest; none on a day without", async () => {
  const later = listed({
    id: 'r-40',
    nextVisit: visit({ scheduledStart: '2026-11-09T15:00:00.000' }),
  });
  const sooner = listed({
    id: 'r-41',
    nextVisit: visit({ scheduledStart: '2026-11-09T09:00:00.000' }),
  });
  const underWay = listed({
    id: 'r-42',
    status: 'in_progress',
    nextVisit: visit({ status: 'in_progress', scheduledStart: '2026-11-09T12:00:00.000' }),
  });
  const store = new JobsStore();
  listRequestsMock.mockResolvedValue({ requests: [later, sooner] });
  await store.load('provider');
  expect(store.nextVisitOn(new Date(2026, 10, 9))?.id).toBe('r-41');
  expect(store.nextVisitOn(new Date(2026, 10, 10))).toBeNull();

  listRequestsMock.mockResolvedValue({ requests: [later, sooner, underWay] });
  await store.load('provider');
  expect(store.nextVisitOn(new Date(2026, 10, 9))?.id).toBe('r-42');
});

test("a listed job is running late from its next visit's start", () => {
  // 9 Nov 10:00 in Beirut is 08:00 UTC.
  const late = new Date(Date.UTC(2026, 10, 9, 8, 15));
  expect(jobsStore.isRunningLate(scheduled, new Date(Date.UTC(2026, 10, 9, 8, 14)))).toBe(false);
  expect(jobsStore.isRunningLate(scheduled, late)).toBe(true);
  expect(
    jobsStore.isRunningLate(listed({ nextVisit: visit({ status: 'in_progress' }) }), late),
  ).toBe(false);
  expect(jobsStore.isRunningLate(pending, late)).toBe(false);
});

test("a listed job is missed once its next visit's window ends with no start", () => {
  // 9 Nov 11:00 in Beirut, the window's end, is 09:00 UTC.
  const ended = new Date(Date.UTC(2026, 10, 9, 9, 0));
  expect(jobsStore.isMissed(scheduled, new Date(Date.UTC(2026, 10, 9, 8, 59)))).toBe(false);
  expect(jobsStore.isMissed(scheduled, ended)).toBe(true);
  expect(jobsStore.isRunningLate(scheduled, ended)).toBe(false);
  expect(jobsStore.isMissed(listed({ nextVisit: visit({ status: 'in_progress' }) }), ended)).toBe(
    false,
  );
  expect(jobsStore.isMissed(pending, ended)).toBe(false);
});

test("switching side goes back to To do, since Waiting is the provider's alone", async () => {
  const store = new JobsStore();
  await store.load('provider');
  store.setSelectedGroup('waiting');

  await store.load('customer');

  expect(store.selectedGroup).toBe('toDo');
});

test('an empty tab holds no jobs, and nothing loaded counts zero', async () => {
  const store = new JobsStore();
  expect(store.selectedJobs).toEqual([]);
  expect(store.counts).toEqual({ toDo: 0, waiting: 0, booked: 0 });

  listRequestsMock.mockResolvedValue({ requests: [scheduled] });
  await store.load('provider');

  expect(store.selectedJobs).toEqual([]);
});

test('the chosen tab survives a reload and goes back to To do on sign-out', async () => {
  listRequestsMock.mockResolvedValue({ requests: [pending, scheduled] });
  await jobsStore.load('provider');
  jobsStore.setSelectedGroup('booked');

  await jobsStore.load('provider');
  expect(jobsStore.selectedJobs).toEqual([scheduled]);

  signOut();
  expect(jobsStore.selectedGroup).toBe('toDo');
});

test('sign-out clears the jobs and drops a load in flight', async () => {
  await jobsStore.load('customer');
  const late = deferred<ListRequestsResponse>();
  listRequestsMock.mockReturnValueOnce(late.promise);
  const loading = jobsStore.load('customer');

  signOut();
  late.resolve({ requests: [scheduled] });
  await loading;

  expect(jobsStore.requests).toEqual([]);
  expect(jobsStore.role).toBeNull();
  expect(jobsStore.hasLoaded).toBe(false);
  expect(jobsStore.isLoading).toBe(false);
});
