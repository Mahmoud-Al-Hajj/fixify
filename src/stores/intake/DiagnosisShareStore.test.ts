import { beforeEach, expect, jest, test } from '@jest/globals';
import { observable, runInAction } from 'mobx';

import type { IntakeDiagnosis, IntakeMessage } from '@/api/intake';
import { AI_STATUS, MESSAGE_SENDER } from '@/lib/enums';
import { shareImageOrText, type ShareResult, type ShareTarget } from '@/lib/share';
import { authStore } from '@/stores/auth/AuthStore';

import {
  DiagnosisShareStore,
  diagnosisShareStore,
  PHOTO_FAILED_MESSAGE,
  SHARE_FAILED_MESSAGE,
  type DiagnosisSource,
} from './DiagnosisShareStore';

jest.mock('@/lib/share', () => ({ shareImageOrText: jest.fn() }));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));
// The singleton's source; each test builds its own.
jest.mock('@/stores/intake/IntakeStore', () => ({ intakeStore: {} }));

const shareMock = jest.mocked(shareImageOrText);
// Captured before beforeEach resets the mocks.
const signOut = jest.mocked(authStore.onSignOut).mock.calls[0][0];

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

function message(id: number, sender: IntakeMessage['sender'], photoIds: number[]): IntakeMessage {
  return {
    id,
    sender,
    body: 'text',
    createdAt: '2026-11-20T10:00:00.000',
    photos: photoIds.map((photoId) => ({ id: photoId, url: `/photos/${photoId}` })),
  };
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const target: ShareTarget = { current: null };

let intake: DiagnosisSource;
let store: DiagnosisShareStore;

beforeEach(() => {
  jest.resetAllMocks();
  shareMock.mockResolvedValue('image');
  intake = observable({
    sessionId: 's1',
    aiStatus: AI_STATUS.DONE,
    diagnosis,
    messages: [message(1, MESSAGE_SENDER.CUSTOMER, [])],
  });
  store = new DiagnosisShareStore(intake);
});

function setIntake(change: Partial<DiagnosisSource>): void {
  runInAction(() => Object.assign(intake, change));
}

test('can share only a finished analysis with a diagnosis', () => {
  expect(store.canShare).toBe(true);

  setIntake({ aiStatus: AI_STATUS.PENDING, diagnosis: null });
  expect(store.canShare).toBe(false);
  store.open();
  expect(store.isOpen).toBe(false);

  setIntake({ aiStatus: AI_STATUS.DONE, diagnosis: null });
  expect(store.canShare).toBe(false);
});

test('opens with the photo off, even after it was on', () => {
  setIntake({ messages: [message(1, MESSAGE_SENDER.CUSTOMER, [7])] });
  store.open();
  store.togglePhoto();
  expect(store.includePhoto).toBe(true);

  store.close();
  store.open();

  expect(store.isOpen).toBe(true);
  expect(store.includePhoto).toBe(false);
});

test("the photo is the customer's first, skipping messages without one", () => {
  setIntake({
    messages: [
      message(1, MESSAGE_SENDER.CUSTOMER, []),
      message(2, MESSAGE_SENDER.AI, []),
      message(3, MESSAGE_SENDER.CUSTOMER, [8, 9]),
    ],
  });

  expect(store.photo).toEqual({ id: 8, url: '/photos/8' });
});

test('without a photo there is nothing to toggle', () => {
  store.open();
  store.togglePhoto();

  expect(store.photo).toBeNull();
  expect(store.includePhoto).toBe(false);
});

test('waits for the photo to load before it can share', async () => {
  setIntake({ messages: [message(1, MESSAGE_SENDER.CUSTOMER, [7])] });
  store.open();
  store.togglePhoto();
  expect(store.canSubmit).toBe(false);
  await store.share(target);
  expect(shareMock).not.toHaveBeenCalled();

  store.photoLoaded();

  expect(store.canSubmit).toBe(true);
});

test('a photo that fails to load is turned off, so the share can go without it', () => {
  setIntake({ messages: [message(1, MESSAGE_SENDER.CUSTOMER, [7])] });
  store.open();
  store.togglePhoto();

  store.photoFailed();

  expect(store.includePhoto).toBe(false);
  expect(store.isPhotoLoaded).toBe(false);
  expect(store.photoError).toBe(PHOTO_FAILED_MESSAGE);
  expect(store.canSubmit).toBe(true);
});

test('a failure from a photo already turned off changes nothing', () => {
  store.open();
  store.photoFailed();

  expect(store.photoError).toBeNull();
});

test('the photo error is cleared by the toggle and by opening again', () => {
  setIntake({ messages: [message(1, MESSAGE_SENDER.CUSTOMER, [7])] });
  store.open();
  store.togglePhoto();
  store.photoFailed();
  store.togglePhoto();
  expect(store.photoError).toBeNull();

  store.photoFailed();
  store.close();
  store.open();
  expect(store.photoError).toBeNull();
});

test('the preview is read as the shared text', () => {
  expect(store.previewLabel).toBe(
    'Share preview: Leaking sink trap\nTrade: Plumber\n• Water drips from the trap.\nAI suggestion, not an inspection',
  );
  setIntake({ diagnosis: null });
  expect(store.previewLabel).toBeNull();
});

test('shares the preview with the text as its fallback', async () => {
  store.open();
  await store.share(target);

  expect(shareMock).toHaveBeenCalledWith(
    target,
    'Leaking sink trap\nTrade: Plumber\n• Water drips from the trap.\nAI suggestion, not an inspection',
  );
  expect(store.isSharing).toBe(false);
  expect(store.error).toBeNull();
  expect(store.isOpen).toBe(true);
});

test('a second tap while sharing does nothing', async () => {
  const pending = deferred<ShareResult>();
  shareMock.mockReturnValue(pending.promise);
  store.open();

  const first = store.share(target);
  await store.share(target);
  expect(store.isSharing).toBe(true);
  pending.resolve('text');
  await first;

  expect(shareMock).toHaveBeenCalledTimes(1);
  expect(store.isSharing).toBe(false);
});

test('a failed share is shown, not thrown', async () => {
  shareMock.mockRejectedValue(new Error('no activity'));
  store.open();

  await expect(store.share(target)).resolves.toBeUndefined();

  expect(store.error).toBe(SHARE_FAILED_MESSAGE);
  expect(store.isSharing).toBe(false);
});

test('another session closes the sheet', () => {
  store.open();
  setIntake({ sessionId: 's2' });

  expect(store.isOpen).toBe(false);
});

test('a share that ends after sign-out lands nowhere', async () => {
  const pending = deferred<ShareResult>();
  shareMock.mockReturnValue(pending.promise);
  store.open();
  const sharing = store.share(target);

  store.reset();
  pending.reject(new Error('late'));
  await sharing;

  expect(store.isOpen).toBe(false);
  expect(store.isSharing).toBe(false);
  expect(store.error).toBeNull();
});

test('sign-out resets the shared store', () => {
  expect(signOut).toBeDefined();
  signOut();

  expect(diagnosisShareStore.isSharing).toBe(false);
  expect(diagnosisShareStore.includePhoto).toBe(false);
});
