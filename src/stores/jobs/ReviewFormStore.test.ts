import { beforeEach, expect, jest, test } from '@jest/globals';

import { createReview, type CreateReviewResponse } from '@/api/requests';
import { ApiError } from '@/lib/apiClient';
import { authStore } from '@/stores/auth/AuthStore';

import {
  COMMENT_TOO_LONG_MESSAGE,
  RATING_MISSING_MESSAGE,
  REVIEW_COMMENT_MAX,
  REVIEW_NOT_SENT_MESSAGE,
  ReviewFormStore,
  reviewFormStore,
} from './ReviewFormStore';

jest.mock('@/api/requests', () => ({ createReview: jest.fn() }));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));

const createReviewMock = jest.mocked(createReview);

// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls.at(-1)![0];

const created: CreateReviewResponse = {
  review: {
    id: 'v-1',
    requestId: 'r-1',
    rating: 4,
    comment: 'Quick and tidy',
    createdAt: '2026-11-07T10:15:00.000',
  },
};

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function openedWith(rating: number | null, comment = ''): ReviewFormStore {
  const store = new ReviewFormStore();
  store.open('r-1');
  if (rating !== null) store.setRating(rating);
  store.setComment(comment);
  return store;
}

beforeEach(() => {
  jest.resetAllMocks();
  createReviewMock.mockResolvedValue(created);
});

test('sends the rating and the trimmed comment, then empties the form', async () => {
  const store = openedWith(4, '  Quick and tidy ');

  await expect(store.submit()).resolves.toBe(true);

  expect(createReviewMock).toHaveBeenCalledWith('r-1', { rating: 4, comment: 'Quick and tidy' });
  expect(store.rating).toBeNull();
  expect(store.comment).toBe('');
  expect(store.isSubmitting).toBe(false);
});

test('a sent review keeps the rating the server took, for the success state', async () => {
  const store = openedWith(4, 'Great');
  expect(store.sentRating).toBeNull();

  await store.submit();

  expect(store.sentRating).toBe(4);
  expect(store.rating).toBeNull();
});

test('a refused review records nothing, and another job clears a sent one', async () => {
  const refused = openedWith(4);
  createReviewMock.mockRejectedValueOnce(new ApiError(500, 'INTERNAL', 'Server error'));
  await refused.submit();
  expect(refused.sentRating).toBeNull();

  const sent = openedWith(5);
  await sent.submit();
  sent.open('r-1');
  expect(sent.sentRating).toBe(5);
  sent.open('r-2');
  expect(sent.sentRating).toBeNull();
});

test('a blank comment is sent as none', async () => {
  const store = openedWith(5, '   ');

  await store.submit();

  expect(createReviewMock).toHaveBeenCalledWith('r-1', { rating: 5, comment: null });
});

test('a missing rating shows only after Submit, and nothing is sent', async () => {
  const store = openedWith(null);
  expect(store.ratingError).toBeUndefined();

  await expect(store.submit()).resolves.toBe(false);

  expect(store.ratingError).toBe(RATING_MISSING_MESSAGE);
  expect(createReviewMock).not.toHaveBeenCalled();
});

test('a comment over the limit is refused; one at the limit is sent', async () => {
  const tooLong = openedWith(3, 'a'.repeat(REVIEW_COMMENT_MAX + 1));
  await expect(tooLong.submit()).resolves.toBe(false);
  expect(tooLong.commentError).toBe(COMMENT_TOO_LONG_MESSAGE);
  expect(createReviewMock).not.toHaveBeenCalled();

  const atLimit = openedWith(3, 'a'.repeat(REVIEW_COMMENT_MAX));
  await expect(atLimit.submit()).resolves.toBe(true);
});

test('a job that can no longer be reviewed says so, keeps the form, and does not retry', async () => {
  const store = openedWith(4, 'Great');
  createReviewMock.mockRejectedValue(
    new ApiError(409, 'CONFLICT', 'This request has already been reviewed'),
  );

  await expect(store.submit()).resolves.toBe(false);

  expect(store.error).toBe(REVIEW_NOT_SENT_MESSAGE);
  expect(store.rating).toBe(4);
  expect(store.comment).toBe('Great');
  expect(createReviewMock).toHaveBeenCalledTimes(1);
});

test('a second tap while sending sends nothing', async () => {
  const store = openedWith(4);
  createReviewMock.mockReturnValue(deferred<CreateReviewResponse>().promise);

  void store.submit();
  await expect(store.submit()).resolves.toBe(false);

  expect(createReviewMock).toHaveBeenCalledTimes(1);
  expect(store.isSubmitting).toBe(true);
});

test('another job starts from an empty form; the same job keeps it', () => {
  const store = openedWith(4, 'Great');

  store.open('r-1');
  expect(store.rating).toBe(4);

  store.open('r-2');
  expect(store.rating).toBeNull();
  expect(store.comment).toBe('');
});

test('sign-out while sending drops the answer', async () => {
  const answer = deferred<CreateReviewResponse>();
  createReviewMock.mockReturnValue(answer.promise);
  reviewFormStore.open('r-1');
  reviewFormStore.setRating(4);
  const sending = reviewFormStore.submit();

  signOut();
  answer.resolve(created);

  await expect(sending).resolves.toBe(false);
  expect(reviewFormStore.jobId).toBeNull();
  expect(reviewFormStore.rating).toBeNull();
  expect(reviewFormStore.isSubmitting).toBe(false);
});
