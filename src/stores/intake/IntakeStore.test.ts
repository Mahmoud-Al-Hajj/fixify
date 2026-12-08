import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';

import {
  addIntakeMessage,
  createIntakeSession,
  getIntakeSession,
  startIntakeAnalysis,
  type IntakeDiagnosis,
  type IntakeMessage,
  type IntakeSession,
} from '@/api/intake';
import { announce } from '@/lib/announce';
import { ApiError } from '@/lib/apiClient';
import {
  requestMicPermission,
  startRecording,
  type Recording,
  type RecordingHandlers,
  type RecordingStopReason,
} from '@/lib/audio';
import { openAppSettings } from '@/lib/links';
import { compressPhoto, pickFromLibrary, takeWithCamera } from '@/lib/photos';
import { getItem, removeItem, setItem } from '@/lib/storage';
import { authStore } from '@/stores/auth/AuthStore';

import { IntakeStore, intakeStore } from './IntakeStore';

jest.mock('@/api/intake', () => ({
  createIntakeSession: jest.fn(),
  addIntakeMessage: jest.fn(),
  getIntakeSession: jest.fn(),
  startIntakeAnalysis: jest.fn(),
  SESSION_ALREADY_BOOKED_CODE: 'SESSION_ALREADY_BOOKED',
  SESSION_VOICE_CAP_REACHED_CODE: 'SESSION_VOICE_CAP_REACHED',
}));
jest.mock('@/lib/photos', () => ({
  pickFromLibrary: jest.fn(),
  takeWithCamera: jest.fn(),
  compressPhoto: jest.fn(),
}));
jest.mock('@/lib/storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));
// Only the sign-out hook is used; the real store would restore a session.
jest.mock('@/stores/auth/AuthStore', () => ({ authStore: { onSignOut: jest.fn() } }));
jest.mock('@/lib/audio', () => ({
  MAX_CLIP_SECONDS: 60,
  openClip: jest.fn(),
  requestMicPermission: jest.fn(),
  startRecording: jest.fn(),
}));
jest.mock('@/lib/announce', () => ({ announce: jest.fn() }));
jest.mock('@/lib/links', () => ({ openAppSettings: jest.fn() }));
jest.mock('@/lib/haptics', () => ({ confirmHaptic: jest.fn(), recordingHaptic: jest.fn() }));

const createMock = jest.mocked(createIntakeSession);
const addMock = jest.mocked(addIntakeMessage);
const getMock = jest.mocked(getIntakeSession);
const startMock = jest.mocked(startIntakeAnalysis);
const pickMock = jest.mocked(pickFromLibrary);
const cameraMock = jest.mocked(takeWithCamera);
const compressMock = jest.mocked(compressPhoto);
const getItemMock = jest.mocked(getItem);
const setItemMock = jest.mocked(setItem);
const removeItemMock = jest.mocked(removeItem);

// Captured before beforeEach resets the mocks: the module registers its
// reset once, when it is first imported.
const signOut = jest.mocked(authStore.onSignOut).mock.calls[0][0];

const NETWORK_ERROR = new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.');

function message(id: number, body: string | null, photoCount = 0): IntakeMessage {
  return {
    id,
    sender: 'customer',
    body,
    createdAt: '2026-10-18T15:02:11.000',
    photos: Array.from({ length: photoCount }, (_, index) => ({
      id: id * 100 + index,
      url: `/intake-sessions/s-1/photos/${id * 100 + index}`,
    })),
  };
}

function session(
  messages: IntakeMessage[],
  overrides: Partial<IntakeSession> = {},
): { session: IntakeSession } {
  return {
    session: {
      id: 's-1',
      aiStatus: 'none',
      diagnosis: null,
      requestId: null,
      createdAt: '2026-10-18T15:02:11.000',
      messages,
      ...overrides,
    },
  };
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

// A store whose session already holds these messages.
async function storeWith(messages: IntakeMessage[]): Promise<IntakeStore> {
  const store = new IntakeStore();
  store.setDraftText('first');
  createMock.mockResolvedValueOnce({
    session: { id: 's-1', aiStatus: 'none', createdAt: '2026-10-18T15:02:11.000' },
  });
  getMock.mockResolvedValueOnce(session(messages));
  await store.send();
  return store;
}

function pickPhotos(...uris: string[]): void {
  pickMock.mockResolvedValueOnce({ status: 'picked', uris });
}

beforeEach(() => {
  jest.resetAllMocks();
  compressMock.mockImplementation((uri) => Promise.resolve(`${uri}.small.jpg`));
  getItemMock.mockResolvedValue(null);
  setItemMock.mockResolvedValue();
  removeItemMock.mockResolvedValue();
});

afterEach(() => {
  jest.useRealTimers();
});

test('the first send creates the session, then reads the conversation from the server', async () => {
  const store = new IntakeStore();
  store.setDraftText('  Water under the kitchen sink  ');
  pickPhotos('file:///a');
  await store.addFromLibrary();
  createMock.mockResolvedValue({
    session: { id: 's-1', aiStatus: 'none', createdAt: '2026-10-18T15:02:11.000' },
  });
  getMock.mockResolvedValue(session([message(1, 'Water under the kitchen sink', 1)]));

  await store.send();

  expect(createMock).toHaveBeenCalledWith({
    body: 'Water under the kitchen sink',
    photoUris: ['file:///a.small.jpg'],
    audioUri: null,
  });
  expect(getMock).toHaveBeenCalledWith('s-1');
  expect(store.sessionId).toBe('s-1');
  expect(store.messages).toEqual([message(1, 'Water under the kitchen sink', 1)]);
  expect(store.draftText).toBe('');
  expect(store.draftPhotos).toEqual([]);
  expect(store.isSending).toBe(false);
});

test('a later send appends the message the server returned, without reading the session again', async () => {
  const store = await storeWith([message(1, 'first')]);
  store.setDraftText('It drips faster at night');
  addMock.mockResolvedValue({ message: message(2, 'It drips faster at night') });

  await store.send();

  expect(addMock).toHaveBeenCalledWith('s-1', {
    body: 'It drips faster at night',
    photoUris: [],
    audioUri: null,
  });
  expect(getMock).toHaveBeenCalledTimes(1);
  expect(store.messagesNewestFirst.map((m) => m.id)).toEqual([2, 1]);
  expect(store.draftText).toBe('');
});

test('a failed send keeps the text and photos and shows why', async () => {
  const store = await storeWith([message(1, 'first')]);
  store.setDraftText('Here is the pipe');
  pickPhotos('file:///pipe');
  await store.addFromLibrary();
  addMock.mockRejectedValue(NETWORK_ERROR);

  await store.send();

  expect(store.sendError).toBe('Could not reach the server.');
  expect(store.draftText).toBe('Here is the pipe');
  expect(store.draftPhotos.map((photo) => photo.uri)).toEqual(['file:///pipe.small.jpg']);
  expect(store.messages).toHaveLength(1);
  expect(store.canSend).toBe(true);
});

test('when the session is created but reading it fails, the draft is gone and sending waits for a reload', async () => {
  const store = new IntakeStore();
  store.setDraftText('Water under the sink');
  createMock.mockResolvedValue({
    session: { id: 's-1', aiStatus: 'none', createdAt: '2026-10-18T15:02:11.000' },
  });
  getMock.mockRejectedValueOnce(NETWORK_ERROR);

  await store.send();

  expect(store.sessionId).toBe('s-1');
  expect(store.draftText).toBe('');
  expect(store.sendError).toBeNull();
  expect(store.loadError).toBe('Could not reach the server.');
  store.setDraftText('More detail');
  expect(store.canSend).toBe(false);
  expect(store.canAddPhotos).toBe(false);

  getMock.mockResolvedValueOnce(session([message(1, 'Water under the sink')]));
  await store.load();

  expect(store.loadError).toBeNull();
  expect(store.messages).toHaveLength(1);
  expect(store.canSend).toBe(true);
});

test('a second send while one is in flight does nothing', async () => {
  const store = await storeWith([message(1, 'first')]);
  store.setDraftText('Second');
  const response = deferred<{ message: IntakeMessage }>();
  addMock.mockReturnValue(response.promise);

  const first = store.send();
  const second = store.send();
  response.resolve({ message: message(2, 'Second') });
  await Promise.all([first, second]);

  expect(addMock).toHaveBeenCalledTimes(1);
  expect(store.messages).toHaveLength(2);
});

test('a message holds at most 5 photos', async () => {
  const store = new IntakeStore();
  pickPhotos('1', '2', '3');
  await store.addFromLibrary();
  expect(pickMock).toHaveBeenLastCalledWith(5);

  pickPhotos('4', '5');
  await store.addFromLibrary();
  expect(pickMock).toHaveBeenLastCalledWith(2);

  expect(store.draftPhotos).toHaveLength(5);
  expect(store.photosLeft).toBe(0);
  expect(store.canAddPhotos).toBe(false);
  expect(store.photoHint).toBe('Up to 5 photos per message.');
  await store.addFromLibrary();
  await store.addFromCamera();
  expect(pickMock).toHaveBeenCalledTimes(2);
  expect(cameraMock).not.toHaveBeenCalled();

  store.removePhoto(store.draftPhotos[0].key);
  expect(store.photosLeft).toBe(1);
  expect(store.photoHint).toBeNull();
});

test('a session holds at most 20 photos, counting the ones already sent', async () => {
  const store = await storeWith([
    message(1, 'first', 5),
    message(2, null, 5),
    message(3, null, 5),
    message(4, null, 3),
  ]);
  expect(store.sessionPhotoCount).toBe(18);
  expect(store.photosLeft).toBe(2);
  expect(store.photoHint).toBeNull();

  pickPhotos('a', 'b');
  await store.addFromLibrary();

  expect(pickMock).toHaveBeenCalledWith(2);
  expect(store.photosLeft).toBe(0);
  expect(store.canAddPhotos).toBe(false);
  expect(store.photoHint).toBe('This problem already has 20 photos.');
});

test('no photo limit is named while a message is sending', async () => {
  const store = new IntakeStore();
  pickPhotos('1', '2', '3', '4', '5');
  await store.addFromLibrary();
  const created = deferred<Awaited<ReturnType<typeof createIntakeSession>>>();
  createMock.mockReturnValue(created.promise);
  getMock.mockResolvedValue(session([message(1, null, 5)]));

  const sending = store.send();
  expect(store.photoHint).toBeNull();
  created.resolve({
    session: { id: 's-1', aiStatus: 'none', createdAt: '2026-10-18T15:02:11.000' },
  });
  await sending;
});

test('a refused camera permission says how to allow it and adds nothing', async () => {
  const store = new IntakeStore();
  cameraMock.mockResolvedValue({ status: 'denied' });

  await store.addFromCamera();

  expect(store.sendError).toBe('Allow camera access in Settings to take a photo.');
  expect(store.draftPhotos).toEqual([]);
  expect(store.isAddingPhotos).toBe(false);
});

test('the Add photos sheet opens only while photos can be added, and a choice closes it', async () => {
  const store = new IntakeStore();
  store.openPhotoChooser();
  expect(store.isChoosingPhotoSource).toBe(true);
  pickPhotos('a');

  await store.addFromLibrary();

  expect(store.isChoosingPhotoSource).toBe(false);
  expect(store.draftPhotos.map((photo) => photo.uri)).toEqual(['a.small.jpg']);

  pickPhotos('b', 'c', 'd', 'e');
  await store.addFromLibrary();
  store.openPhotoChooser();
  expect(store.isChoosingPhotoSource).toBe(false);
});

test('closing the Add photos sheet opens no picker', () => {
  const store = new IntakeStore();
  store.openPhotoChooser();

  store.closePhotoChooser();

  expect(store.isChoosingPhotoSource).toBe(false);
  expect(pickMock).not.toHaveBeenCalled();
  expect(cameraMock).not.toHaveBeenCalled();
});

test('a photo that fails to compress is left out and the others are kept', async () => {
  const store = new IntakeStore();
  pickPhotos('a', 'broken', 'c');
  compressMock.mockImplementation((uri) =>
    uri === 'broken'
      ? Promise.reject(new Error('decode failed'))
      : Promise.resolve(`${uri}.small.jpg`),
  );

  await store.addFromLibrary();

  expect(store.draftPhotos.map((photo) => photo.uri)).toEqual(['a.small.jpg', 'c.small.jpg']);
  expect(store.sendError).toBe("We couldn't add a photo. Try again.");
});

test('a message over 2000 characters is not sent', async () => {
  const store = new IntakeStore();
  store.setDraftText('x'.repeat(2001));

  expect(store.textError).toBe('Message must be 2000 characters or fewer');
  expect(store.canSend).toBe(false);
  await store.send();
  expect(createMock).not.toHaveBeenCalled();
});

test('a load that started before a send does not drop the sent message', async () => {
  const store = await storeWith([message(1, 'first')]);
  const staleLoad = deferred<{ session: IntakeSession }>();
  getMock.mockReturnValueOnce(staleLoad.promise);
  const loading = store.load();
  store.setDraftText('Second');
  addMock.mockResolvedValue({ message: message(2, 'Second') });

  await store.send();
  staleLoad.resolve(session([message(1, 'first')]));
  await loading;

  expect(store.messages.map((m) => m.id)).toEqual([1, 2]);
  expect(store.isLoading).toBe(false);
});

test('sign-out during a send clears everything, and the send never lands', async () => {
  const store = await storeWith([message(1, 'first')]);
  store.setDraftText('Second');
  const response = deferred<{ message: IntakeMessage }>();
  addMock.mockReturnValue(response.promise);

  const sending = store.send();
  store.reset();
  response.resolve({ message: message(2, 'Second') });
  await sending;

  expect(store.sessionId).toBeNull();
  expect(store.messages).toEqual([]);
  expect(store.draftText).toBe('');
  expect(store.isSending).toBe(false);
});

test('the shared store resets on sign-out', async () => {
  intakeStore.setDraftText('Water under the sink');

  signOut();

  expect(intakeStore.draftText).toBe('');
});

// --- Analysis (C1-6a) ---

const diagnosis: IntakeDiagnosis = {
  observations: ['Water pools under the sink.'],
  title: 'Leaking trap under the sink',
  confidence: 'medium',
  missingInfo: null,
  category: 'Plumber',
  categoryId: 2,
  serviceType: 'repair',
  durationMinutes: 90,
  explanation: 'The slip nut on the trap is probably loose.',
  isUrgent: false,
  safetyNote: null,
  suggestedParts: [],
};

function aiMessage(id: number): IntakeMessage {
  return { ...message(id, diagnosis.explanation), sender: 'ai' };
}

const pending = (messages: IntakeMessage[]) => session(messages, { aiStatus: 'pending' });

// A focused chat whose session holds one message with text; GET answers
// with `next` from then on unless a test queues something else.
async function focusedStore(
  next = session([message(1, 'Water under the sink')]),
): Promise<IntakeStore> {
  const store = await storeWith([message(1, 'Water under the sink')]);
  getMock.mockResolvedValue(next);
  await store.focus();
  return store;
}

async function startedStore(): Promise<IntakeStore> {
  const store = await focusedStore();
  startMock.mockResolvedValue({ aiStatus: 'pending' });
  getMock.mockResolvedValue(pending([message(1, 'Water under the sink')]));
  await store.startAnalysis();
  getMock.mockClear();
  return store;
}

test('Get diagnosis starts the analysis, then polls every 2 s until there is a result', async () => {
  jest.useFakeTimers();
  const store = await startedStore();
  expect(startMock).toHaveBeenCalledWith('s-1');
  expect(store.analysisView).toBe('pending');
  expect(store.canSend).toBe(false);

  await jest.advanceTimersByTimeAsync(2_000);
  expect(getMock).toHaveBeenCalledTimes(1);
  expect(store.analysisView).toBe('pending');

  getMock.mockResolvedValue(
    session([message(1, 'Water under the sink'), aiMessage(2)], { aiStatus: 'done', diagnosis }),
  );
  await jest.advanceTimersByTimeAsync(2_000);
  expect(getMock).toHaveBeenCalledTimes(2);
  expect(store.analysisView).toBe('done');
  expect(store.diagnosis).toEqual(diagnosis);

  await jest.advanceTimersByTimeAsync(10_000);
  expect(getMock).toHaveBeenCalledTimes(2);
});

test('what the AI noticed points into the photos the customer sent', async () => {
  const box: [number, number, number, number] = [100, 200, 600, 700];
  const store = await focusedStore(
    session([message(1, 'Water under the sink', 2), aiMessage(2)], {
      aiStatus: 'done',
      diagnosis: { ...diagnosis, observationPhotos: [{ photoId: 101, box }] },
    }),
  );

  expect(store.observations).toEqual([
    { text: diagnosis.observations[0], spot: { photo: store.messages[0]?.photos[1], box } },
  ]);
});

test('still pending 60 s after the 202, the analysis shows as failed and polling stops', async () => {
  jest.useFakeTimers();
  const store = await startedStore();

  await jest.advanceTimersByTimeAsync(58_000);
  expect(store.analysisView).toBe('pending');
  await jest.advanceTimersByTimeAsync(2_000);

  expect(store.analysisView).toBe('failed');
  expect(store.analysisTimedOut).toBe(true);
  expect(getMock).toHaveBeenCalledTimes(30);
  await jest.advanceTimersByTimeAsync(10_000);
  expect(getMock).toHaveBeenCalledTimes(30);
});

test('past 25 s the wait is marked slow, and a new analysis starts not slow', async () => {
  jest.useFakeTimers();
  const store = await startedStore();
  expect(store.analysisReadingLine).toBe('Reading your message');

  await jest.advanceTimersByTimeAsync(24_000);
  expect(store.analysisIsSlow).toBe(false);
  await jest.advanceTimersByTimeAsync(2_000);
  expect(store.analysisIsSlow).toBe(true);

  store.reset();
  expect(store.analysisIsSlow).toBe(false);
});

test('the opening lines show until the customer starts a draft', () => {
  const store = new IntakeStore();
  expect(store.showsStarters).toBe(true);
  store.setDraftText('The tap drips');
  expect(store.showsStarters).toBe(false);
  store.setDraftText('  ');
  expect(store.showsStarters).toBe(true);
});

test('leaving the chat stops polling; coming back reads once, then polls again', async () => {
  jest.useFakeTimers();
  const store = await startedStore();
  await jest.advanceTimersByTimeAsync(2_000);
  expect(getMock).toHaveBeenCalledTimes(1);

  store.blur();
  await jest.advanceTimersByTimeAsync(10_000);
  expect(getMock).toHaveBeenCalledTimes(1);

  await store.focus();
  expect(getMock).toHaveBeenCalledTimes(2);
  await jest.advanceTimersByTimeAsync(2_000);
  expect(getMock).toHaveBeenCalledTimes(3);
});

test('a diagnosis that arrives while waiting is revealed, until the chat is left', async () => {
  jest.useFakeTimers();
  const store = await startedStore();
  expect(store.justDiagnosed).toBe(false);

  getMock.mockResolvedValue(
    session([message(1, 'Water under the sink'), aiMessage(2)], { aiStatus: 'done', diagnosis }),
  );
  await jest.advanceTimersByTimeAsync(2_000);
  expect(store.justDiagnosed).toBe(true);

  await store.load();
  expect(store.justDiagnosed).toBe(true);

  store.blur();
  expect(store.justDiagnosed).toBe(false);
  await store.focus();
  expect(store.justDiagnosed).toBe(false);
});

test('a session already diagnosed when it loads shows its result at once', async () => {
  const store = await focusedStore(
    session([message(1, 'Water under the sink'), aiMessage(2)], { aiStatus: 'done', diagnosis }),
  );

  expect(store.analysisView).toBe('done');
  expect(store.justDiagnosed).toBe(false);
});

test('starting over clears the reveal', async () => {
  jest.useFakeTimers();
  const store = await startedStore();
  getMock.mockResolvedValue(
    session([message(1, 'Water under the sink'), aiMessage(2)], { aiStatus: 'done', diagnosis }),
  );
  await jest.advanceTimersByTimeAsync(2_000);

  store.reset();

  expect(store.justDiagnosed).toBe(false);
});

test('the deadline counts from the 202, not from coming back to the chat', async () => {
  jest.useFakeTimers();
  const store = await startedStore();
  await jest.advanceTimersByTimeAsync(10_000);
  store.blur();
  await jest.advanceTimersByTimeAsync(55_000);
  getMock.mockClear();

  await store.focus();

  expect(getMock).toHaveBeenCalledTimes(1);
  expect(store.analysisView).toBe('failed');
  await jest.advanceTimersByTimeAsync(10_000);
  expect(getMock).toHaveBeenCalledTimes(1);
});

test('an analysis already running is followed instead of refused', async () => {
  jest.useFakeTimers();
  const store = await focusedStore();
  startMock.mockRejectedValue(new ApiError(409, 'ANALYSIS_PENDING', 'Already running'));
  getMock.mockResolvedValue(pending([message(1, 'Water under the sink')]));
  getMock.mockClear();

  await store.startAnalysis();

  expect(getMock).toHaveBeenCalledTimes(1);
  expect(store.analysisView).toBe('pending');
  expect(store.analysisError).toBeNull();
  await jest.advanceTimersByTimeAsync(2_000);
  expect(getMock).toHaveBeenCalledTimes(2);
});

test('a booked refusal shows the booked state, not an error', async () => {
  const store = await focusedStore();
  startMock.mockRejectedValue(new ApiError(409, 'SESSION_ALREADY_BOOKED', 'Already booked'));

  await store.startAnalysis();

  expect(store.isBooked).toBe(true);
  expect(store.analysisError).toBeNull();
  store.setDraftText('More detail');
  expect(store.canSend).toBe(false);
  expect(store.canStartAnalysis).toBe(false);
});

test('the attempt cap hides every way to run the diagnosis again', async () => {
  const store = await focusedStore();
  startMock.mockRejectedValue(
    new ApiError(429, 'ANALYSIS_CAP_REACHED', 'A problem can be diagnosed at most 3 times'),
  );

  await store.startAnalysis();

  expect(store.capReached).toBe(true);
  expect(store.analysisError).toBe('A problem can be diagnosed at most 3 times');
  expect(store.canStartAnalysis).toBe(false);
  expect(store.analysisHint).toBeNull();
});

test('Get diagnosis says the customer must write first, until a message has text', async () => {
  const store = await focusedStore(session([message(1, null, 1)]));
  expect(store.canStartAnalysis).toBe(false);
  expect(store.analysisHint).toBe('Send a message or a voice note about the problem first.');

  getMock.mockResolvedValue(session([message(1, null, 1), message(2, 'Water under the sink')]));
  await store.load();

  expect(store.canStartAnalysis).toBe(true);
  expect(store.analysisHint).toBeNull();
});

test.each([
  [429, 'ANALYSIS_RATE_LIMITED', 'Too many diagnoses this hour; try again later'],
  [503, 'AI_NOT_CONFIGURED', 'The diagnosis is not available right now; choose a trade instead'],
  [0, 'NETWORK_ERROR', 'Could not reach the server.'],
])('a %p %s refusal shows its message and leaves Try again', async (status, code, text) => {
  const store = await focusedStore();
  startMock.mockRejectedValue(new ApiError(status, code, text));

  await store.startAnalysis();

  expect(store.analysisError).toBe(text);
  expect(store.capReached).toBe(false);
  expect(store.isStarting).toBe(false);
  expect(store.canStartAnalysis).toBe(true);
});

test('a diagnosis with no trade, or one the server could not read, has its own view', async () => {
  const noTrade = await focusedStore(
    session([message(1, 'Odd noise'), aiMessage(2)], {
      aiStatus: 'done',
      diagnosis: { ...diagnosis, category: null, categoryId: null },
    }),
  );
  expect(noTrade.analysisView).toBe('noTrade');

  const unreadable = await focusedStore(
    session([message(1, 'Odd noise')], { aiStatus: 'done', diagnosis: null }),
  );
  expect(unreadable.analysisView).toBe('failed');
});

test("the AI's ask in its message brings the quick replies, without a second bubble", async () => {
  const ask = { kind: 'detail' as const, ask: 'What is wrong in your kitchen?' };
  const store = await focusedStore(
    session([message(1, 'Something is wrong in my kitchen'), aiMessage(2)], {
      aiStatus: 'done',
      diagnosis: {
        ...diagnosis,
        confidence: 'low',
        category: null,
        categoryId: null,
        missingInfo: ask,
      },
    }),
  );

  expect(store.analysisView).toBe('noTrade');
  expect(store.showsAskReplies).toBe(true);
  expect(store.diagnosisAsk).toBeNull();
});

test('a medium read with no ask from the server asks in its own bubble', async () => {
  const store = await focusedStore(
    session([message(1, 'Leak'), aiMessage(2)], { aiStatus: 'done', diagnosis }),
  );

  expect(store.showsAskReplies).toBe(true);
  expect(store.diagnosisAsk).toBe(
    'A close-up of the problem could make me surer. Can you send one?',
  );
});

test('a high read asks nothing, and neither does one at the attempt cap', async () => {
  const high = await focusedStore(
    session([message(1, 'Leak'), aiMessage(2)], {
      aiStatus: 'done',
      diagnosis: { ...diagnosis, confidence: 'high' },
    }),
  );
  expect(high.showsAskReplies).toBe(false);
  expect(high.diagnosisAsk).toBeNull();

  const ask = { kind: 'photo' as const, ask: 'A photo of the trap would help.' };
  const capped = await focusedStore(
    session([message(1, 'Leak'), aiMessage(2), message(3, 'More')], {
      aiStatus: 'done',
      diagnosis: { ...diagnosis, missingInfo: ask },
    }),
  );
  startMock.mockRejectedValue(
    new ApiError(429, 'ANALYSIS_CAP_REACHED', 'A problem can be diagnosed at most 3 times'),
  );
  await capped.startAnalysis();
  expect(capped.showsAskReplies).toBe(false);
});

test('before the first diagnosis, text with no photo hints that one would help', async () => {
  const store = await focusedStore();
  expect(store.canStartAnalysis).toBe(true);
  expect(store.analysisHint).toBe('A photo would help the provider.');

  pickPhotos('file:///a.jpg');
  await store.addFromLibrary();
  expect(store.analysisHint).toBeNull();

  store.removePhoto(store.draftPhotos[0]?.key ?? '');
  getMock.mockResolvedValue(session([message(1, 'Water under the sink', 1)]));
  await store.load();
  expect(store.analysisHint).toBeNull();
});

test('a malformed diagnosis is a load error, never shown', async () => {
  const store = await focusedStore(
    session([message(1, 'Leak'), aiMessage(2)], {
      aiStatus: 'done',
      diagnosis: { ...diagnosis, observations: undefined as unknown as string[] },
    }),
  );

  expect(store.loadError).toBe('Something went wrong. Please try again.');
  expect(store.diagnosis).toBeNull();
});

test('Diagnose again waits for something new from the customer', async () => {
  const done = { aiStatus: 'done' as const, diagnosis };
  const store = await focusedStore(session([message(1, 'Leak'), aiMessage(2)], done));
  expect(store.canStartAnalysis).toBe(false);
  expect(store.analysisHint).toBe('Send a photo or more detail, then diagnose again.');

  getMock.mockResolvedValue(session([message(1, 'Leak'), aiMessage(2), message(3, null, 1)], done));
  await store.load();

  expect(store.hasNewDetails).toBe(true);
  expect(store.canStartAnalysis).toBe(true);
  expect(store.analysisHint).toBeNull();
});

test('a session the server shows as booked is frozen until a new one starts', async () => {
  jest.useFakeTimers();
  const store = await focusedStore(
    session([message(1, 'Water under the sink')], { requestId: 'r-1' }),
  );
  expect(store.isBooked).toBe(true);
  store.setDraftText('One more thing');
  expect(store.canSend).toBe(false);
  expect(store.canStartAnalysis).toBe(false);

  store.startNew();

  expect(store.sessionId).toBeNull();
  expect(store.isBooked).toBe(false);
  expect(store.analysisView).toBe('none');
  expect(store.messages).toEqual([]);
  store.setDraftText('A new problem');
  expect(store.canSend).toBe(true);
});

test('starting over while polling stops the polling', async () => {
  jest.useFakeTimers();
  const store = await startedStore();

  store.startNew();
  await jest.advanceTimersByTimeAsync(10_000);

  expect(getMock).not.toHaveBeenCalled();
  expect(store.analysisView).toBe('none');
});

test('a new problem can be started only from an unbooked conversation', async () => {
  expect(new IntakeStore().canStartOver).toBe(false);

  const store = await storeWith([message(1, 'Water under the sink')]);
  expect(store.canStartOver).toBe(true);

  store.startNew();
  expect(store.canStartOver).toBe(false);
});

// --- The conversation kept across launches (IN2) ---

test('the first send keeps the session id; starting over drops it', async () => {
  const store = await storeWith([message(1, 'Water under the sink')]);
  expect(setItemMock).toHaveBeenCalledWith('intake.sessionId', 's-1');

  store.startNew();

  expect(removeItemMock).toHaveBeenCalledWith('intake.sessionId');
});

test('opening the chat with no session reads the kept one back', async () => {
  getItemMock.mockResolvedValue('s-1');
  getMock.mockResolvedValue(session([message(1, 'Water under the sink')]));
  const store = new IntakeStore();

  await store.focus();

  expect(getMock).toHaveBeenCalledWith('s-1');
  expect(store.sessionId).toBe('s-1');
  expect(store.messages).toEqual([message(1, 'Water under the sink')]);
});

test('the kept id is read only once', async () => {
  const store = new IntakeStore();
  await store.focus();
  store.blur();
  await store.focus();

  expect(getItemMock).toHaveBeenCalledTimes(1);
});

test('a kept session the server does not have starts a fresh conversation', async () => {
  getItemMock.mockResolvedValue('gone');
  getMock.mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'Intake session not found'));
  const store = new IntakeStore();

  await store.focus();

  expect(store.sessionId).toBeNull();
  expect(store.loadError).toBeNull();
  expect(removeItemMock).toHaveBeenCalledWith('intake.sessionId');
});

test('unreadable storage starts a fresh conversation without an error', async () => {
  getItemMock.mockRejectedValue(new Error('storage'));
  const store = new IntakeStore();

  await store.focus();

  expect(store.sessionId).toBeNull();
  expect(store.loadError).toBeNull();
  expect(getMock).not.toHaveBeenCalled();
});

test('a send made while the kept id is read wins over it', async () => {
  const kept = deferred<string | null>();
  getItemMock.mockReturnValue(kept.promise);
  const store = new IntakeStore();
  const focusing = store.focus();
  store.setDraftText('A new problem');
  createMock.mockResolvedValue({
    session: { id: 's-2', aiStatus: 'none', createdAt: '2026-10-18T15:02:11.000' },
  });
  getMock.mockResolvedValue(session([message(2, 'A new problem')], { id: 's-2' }));
  await store.send();

  kept.resolve('s-1');
  await focusing;

  expect(store.sessionId).toBe('s-2');
  expect(getMock).not.toHaveBeenCalledWith('s-1');
});

test('a booked conversation offers no new problem from the header', async () => {
  jest.useFakeTimers();
  const store = await focusedStore(
    session([message(1, 'Water under the sink')], { requestId: 'r-1' }),
  );

  expect(store.canStartOver).toBe(false);
});

// --- Trade choice and booking from the session (C1-6b) ---

test('keeping the diagnosed trade books its length; another trade books 60 minutes', async () => {
  const store = await focusedStore(
    session([message(1, 'Water under the sink'), aiMessage(2)], { aiStatus: 'done', diagnosis }),
  );

  expect(store.diagnosedTrade).toBe(2);
  expect(store.bookingFor(2)).toEqual({
    intakeSessionId: 's-1',
    durationMinutes: 90,
    isUrgent: false,
  });
  expect(store.bookingFor(5)).toEqual({
    intakeSessionId: 's-1',
    durationMinutes: 60,
    isUrgent: false,
  });
});

test('an urgent diagnosis presets urgency only while its trade is kept', async () => {
  const store = await focusedStore(
    session([message(1, 'Water under the sink'), aiMessage(2)], {
      aiStatus: 'done',
      diagnosis: { ...diagnosis, isUrgent: true },
    }),
  );

  expect(store.bookingFor(2)?.isUrgent).toBe(true);
  expect(store.bookingFor(5)?.isUrgent).toBe(false);
});

test('a diagnosis with no trade suggests none and books 60 minutes', async () => {
  const store = await focusedStore(
    session([message(1, 'My cat stopped eating'), aiMessage(2)], {
      aiStatus: 'done',
      diagnosis: { ...diagnosis, category: null, categoryId: null },
    }),
  );

  expect(store.analysisView).toBe('noTrade');
  expect(store.diagnosedTrade).toBeNull();
  expect(store.bookingFor(2)).toEqual({
    intakeSessionId: 's-1',
    durationMinutes: 60,
    isUrgent: false,
  });
});

test('no trade can be chosen before the customer has written, or once booked', async () => {
  const store = await storeWith([message(1, null, 1)]);
  getMock.mockResolvedValue(session([message(1, null, 1)]));
  await store.focus();
  expect(store.canChooseTrade).toBe(false);
  expect(store.bookingFor(2)).toBeNull();

  getMock.mockResolvedValue(session([message(1, 'Water under the sink')], { requestId: 'r-1' }));
  await store.focus();
  expect(store.canChooseTrade).toBe(false);
});

test('a 503 from an unconfigured AI offers the trade choice; starting over clears it', async () => {
  const store = await focusedStore();
  startMock.mockRejectedValue(
    new ApiError(503, 'AI_NOT_CONFIGURED', 'The diagnosis is not available right now'),
  );

  await store.startAnalysis();

  expect(store.aiUnavailable).toBe(true);
  expect(store.analysisView).toBe('none');
  expect(store.canChooseTrade).toBe(true);
  store.openTradePicker();
  expect(store.isChoosingTrade).toBe(true);
  store.closeTradePicker();
  expect(store.isChoosingTrade).toBe(false);
  store.openTradePicker();

  store.startNew();
  expect(store.aiUnavailable).toBe(false);
  expect(store.isChoosingTrade).toBe(false);
});

const micMock = jest.mocked(requestMicPermission);
const recordMock = jest.mocked(startRecording);
const announceMock = jest.mocked(announce);

// A recording that hands its clip over on stop; tick plays the recorder's
// elapsed-time reads, stopped a stop the recorder reports by itself.
function fakeRecording(clip = { uri: 'file:///cache/voice.m4a', seconds: 12.4 }) {
  let handlers: RecordingHandlers = { onTick: () => {}, onStopped: () => {} };
  const recording = {
    stop: jest.fn<Recording['stop']>(() => Promise.resolve(clip)),
    cancel: jest.fn<Recording['cancel']>(),
  };
  micMock.mockResolvedValue('granted');
  recordMock.mockImplementation((given) => {
    handlers = given;
    return Promise.resolve(recording);
  });
  return {
    recording,
    tick: (seconds: number) => handlers.onTick(seconds),
    stopped: (reason: RecordingStopReason) => handlers.onStopped(reason),
  };
}

// Lets a stop started by an event (not awaited) land.
async function settle(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

async function recordedStore(): Promise<IntakeStore> {
  const store = new IntakeStore();
  fakeRecording();
  await store.startRecording();
  await store.stopRecording();
  return store;
}

test('a recording counts up to the limit, then becomes the draft clip, announced', async () => {
  const store = new IntakeStore();
  const { recording, tick } = fakeRecording();

  await store.startRecording();
  expect(store.isRecording).toBe(true);
  expect(store.canSend).toBe(false);
  expect(store.canRecord).toBe(false);
  expect(announceMock).toHaveBeenCalledWith('Recording');
  tick(12.4);
  expect(store.recordingView).toEqual({ label: '0:12 / 1:00', progress: 12.4 / 60 });

  await store.stopRecording();

  expect(recording.stop).toHaveBeenCalledTimes(1);
  expect(store.isRecording).toBe(false);
  expect(store.recordingView).toBeNull();
  expect(store.draftAudio).toEqual({ uri: 'file:///cache/voice.m4a', seconds: 12.4 });
  expect(store.draftVoiceNote?.label).toBe('0:12');
  expect(announceMock).toHaveBeenLastCalledWith('Voice note recorded, 12 seconds');
  expect(store.canSend).toBe(true);
  expect(store.canRecord).toBe(false);
});

test('a recording stops by itself at 60 seconds', async () => {
  const store = new IntakeStore();
  const { recording, tick } = fakeRecording({ uri: 'file:///cache/voice.m4a', seconds: 60 });
  await store.startRecording();

  tick(60.1);
  await Promise.resolve();
  await Promise.resolve();

  expect(recording.stop).toHaveBeenCalledTimes(1);
  expect(store.draftAudio?.seconds).toBe(60);
});

test('a refused microphone says how to allow it and records nothing', async () => {
  const store = new IntakeStore();
  micMock.mockResolvedValue('denied');

  await store.startRecording();

  expect(store.sendError).toBe('Allow the microphone to record a voice note.');
  expect(store.canOpenMicSettings).toBe(false);
  expect(recordMock).not.toHaveBeenCalled();
  expect(store.isStartingRecording).toBe(false);
  expect(store.canRecord).toBe(true);
});

test('a recorder that fails to start or stop says so and keeps no clip', async () => {
  const store = new IntakeStore();
  micMock.mockResolvedValue('granted');
  recordMock.mockRejectedValue(new Error('prepare failed'));

  await store.startRecording();
  expect(store.sendError).toBe("We couldn't record. Try again.");
  expect(store.isRecording).toBe(false);

  const { recording } = fakeRecording();
  recording.stop.mockRejectedValue(new Error('no file'));
  await store.startRecording();
  await store.stopRecording();
  expect(store.sendError).toBe("We couldn't keep that voice note. Record it again.");
  expect(store.draftAudio).toBeNull();
  expect(store.isRecording).toBe(false);
});

test('discarding a recording keeps nothing; reset discards one in progress', async () => {
  const store = new IntakeStore();
  const first = fakeRecording();
  await store.startRecording();

  store.cancelRecording();
  first.tick(5);

  expect(first.recording.cancel).toHaveBeenCalledTimes(1);
  expect(store.isRecording).toBe(false);
  expect(store.draftAudio).toBeNull();

  const second = fakeRecording();
  await store.startRecording();
  store.reset();
  expect(second.recording.cancel).toHaveBeenCalledTimes(1);
  expect(store.isRecording).toBe(false);
});

test('a recording that starts after a reset is discarded', async () => {
  const store = new IntakeStore();
  const { recording } = fakeRecording();
  const pending = deferred<Recording>();
  recordMock.mockReturnValue(pending.promise);
  const started = store.startRecording();
  await Promise.resolve();
  expect(recordMock).toHaveBeenCalledTimes(1);

  store.reset();
  pending.resolve(recording);
  await started;

  expect(recording.cancel).toHaveBeenCalledTimes(1);
  expect(store.isRecording).toBe(false);
});

test('the draft clip can be removed, which frees the mic', async () => {
  const store = await recordedStore();

  store.removeVoiceNote();

  expect(store.draftAudio).toBeNull();
  expect(store.draftVoiceNote).toBeNull();
  expect(store.canRecord).toBe(true);
});

test('a voice note goes with the message and the draft clears once the server has it', async () => {
  const store = await recordedStore();
  createMock.mockResolvedValue({
    session: { id: 's-1', aiStatus: 'none', createdAt: '2026-10-18T15:02:11.000' },
  });
  getMock.mockResolvedValue(session([message(1, null)]));

  await store.send();

  expect(createMock).toHaveBeenCalledWith({
    body: null,
    photoUris: [],
    audioUri: 'file:///cache/voice.m4a',
  });
  expect(store.draftAudio).toBeNull();
});

test.each([
  [
    new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body too large'),
    0,
    'That voice note is too large. Record a shorter one.',
  ],
  [
    new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body too large'),
    1,
    'That message is too large. Try fewer photos or a shorter voice note.',
  ],
  [
    new ApiError(400, 'VALIDATION_FAILED', 'A voice note must be AAC audio'),
    0,
    "That message couldn't be sent. Try again.",
  ],
  [
    new ApiError(400, 'SESSION_VOICE_CAP_REACHED', 'A problem can have at most 3 voice notes'),
    0,
    'This problem already has 3 voice notes.',
  ],
])(
  'a refused turn with a clip is worded for it (%s, %i photos); the draft is kept',
  async (err, photoCount, text) => {
    const store = await recordedStore();
    if (photoCount > 0) {
      pickPhotos('a');
      await store.addFromLibrary();
    }
    createMock.mockRejectedValue(err);

    await store.send();

    expect(store.sendError).toBe(text);
    expect(store.draftAudio).not.toBeNull();
  },
);

test('a refused turn without a clip keeps the usual wording', async () => {
  const store = new IntakeStore();
  store.setDraftText('Water under the sink');
  createMock.mockRejectedValue(new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body too large'));

  await store.send();

  expect(store.sendError).toBe('Request body too large');
});

function voiceMessage(id: number, photoCount = 0): IntakeMessage {
  return {
    ...message(id, null, photoCount),
    audio: { url: `/intake-sessions/s-1/messages/${id}/audio`, seconds: 42 },
  };
}

test('a voice note alone describes the problem: diagnosis and booking open', async () => {
  const store = await focusedStore(session([voiceMessage(1, 2)]));

  expect(store.hasCustomerWords).toBe(true);
  expect(store.canStartAnalysis).toBe(true);
  expect(store.analysisHint).toBeNull();
  expect(store.canChooseTrade).toBe(true);
  expect(store.bookingFor(2)).not.toBeNull();
  expect(store.analysisReadingLine).toBe('Reading your voice note and 2 photos');
});

test('the reading line names text first, then photos and voice notes', async () => {
  const store = await focusedStore(
    session([message(1, 'Water under the sink', 1), voiceMessage(2)]),
  );

  expect(store.analysisReadingLine).toBe('Reading your message, 1 photo and 1 voice note');
});

test('a server before voice notes leaves audio out, read as none', async () => {
  const { audio: _left, ...older } = voiceMessage(1);
  const store = await focusedStore(session([older]));

  expect(store.hasCustomerWords).toBe(false);
  expect(store.sessionVoiceNoteCount).toBe(0);
});

test('three voice notes in a session turn the mic off and say why', async () => {
  const store = await focusedStore(session([voiceMessage(1), voiceMessage(2)]));
  expect(store.canRecord).toBe(true);
  expect(store.voiceHint).toBeNull();

  getMock.mockResolvedValue(session([voiceMessage(1), voiceMessage(2), voiceMessage(3)]));
  await store.load();

  expect(store.canRecord).toBe(false);
  expect(store.voiceHint).toBe('This problem already has 3 voice notes.');
});

test('the opening lines hide while a clip is recorded or waiting', async () => {
  const store = new IntakeStore();
  const { tick } = fakeRecording();
  expect(store.showsStarters).toBe(true);

  await store.startRecording();
  tick(3);
  expect(store.showsStarters).toBe(false);

  await store.stopRecording();
  expect(store.showsStarters).toBe(false);

  store.removeVoiceNote();
  expect(store.showsStarters).toBe(true);
});

test.each(['background', 'error'] as const)(
  'a recording stopped by %s is kept as the draft and says so',
  async (reason) => {
    const store = new IntakeStore();
    const { recording, stopped } = fakeRecording();
    await store.startRecording();

    stopped(reason);
    await settle();

    expect(recording.stop).toHaveBeenCalledTimes(1);
    expect(store.draftAudio).not.toBeNull();
    expect(store.voiceHint).toBe('Recording stopped.');
    expect(announceMock).toHaveBeenLastCalledWith(
      'Recording stopped. Voice note recorded, 12 seconds',
    );
  },
);

test('a recording the recorder finishes at its limit is kept without a notice', async () => {
  const store = new IntakeStore();
  const { stopped } = fakeRecording({ uri: 'file:///cache/voice.m4a', seconds: 60 });
  await store.startRecording();

  stopped('finished');
  await settle();

  expect(store.draftAudio?.seconds).toBe(60);
  expect(store.voiceHint).toBeNull();
});

test('a recorder error whose clip cannot be kept says so', async () => {
  const store = new IntakeStore();
  const { recording, stopped } = fakeRecording();
  recording.stop.mockRejectedValue(new Error('broken file'));
  await store.startRecording();

  stopped('error');
  await settle();

  expect(store.draftAudio).toBeNull();
  expect(store.sendError).toBe("We couldn't keep that voice note. Record it again.");
  expect(store.isRecording).toBe(false);
});

test('a stop reported after the customer stopped is ignored', async () => {
  const store = new IntakeStore();
  const { recording, stopped } = fakeRecording();
  await store.startRecording();
  await store.stopRecording();

  stopped('background');
  await settle();

  expect(recording.stop).toHaveBeenCalledTimes(1);
  expect(store.voiceHint).toBeNull();
});

test('leaving the chat keeps a recording as the draft; a reset discards it', async () => {
  const store = new IntakeStore();
  const first = fakeRecording();
  await store.startRecording();

  store.blur();
  await settle();

  expect(first.recording.stop).toHaveBeenCalledTimes(1);
  expect(store.draftAudio).not.toBeNull();
  expect(store.voiceHint).toBe('Recording stopped.');

  store.reset();
  expect(store.draftAudio).toBeNull();
  expect(store.voiceHint).toBeNull();
});

test('leaving the chat while the microphone is asked for records nothing', async () => {
  const store = new IntakeStore();
  fakeRecording();
  const asking = deferred<'granted'>();
  micMock.mockReturnValue(asking.promise);
  const started = store.startRecording();

  store.blur();
  asking.resolve('granted');
  await started;

  expect(recordMock).not.toHaveBeenCalled();
  expect(store.isStartingRecording).toBe(false);
});

test('a clip under a second is dropped with a nudge, which the next start clears', async () => {
  const store = new IntakeStore();
  fakeRecording({ uri: 'file:///cache/voice.m4a', seconds: 0.4 });
  await store.startRecording();

  await store.stopRecording();

  expect(store.draftAudio).toBeNull();
  expect(store.voiceHint).toBe('Too short to send. Tap the mic and talk.');
  expect(announceMock).toHaveBeenLastCalledWith('Too short to send. Tap the mic and talk.');

  fakeRecording();
  await store.startRecording();
  expect(store.voiceHint).toBeNull();
});

test('a microphone refused for good offers Settings; a failure to open them says so', async () => {
  const store = new IntakeStore();
  micMock.mockResolvedValue('blocked');

  await store.startRecording();

  expect(store.sendError).toBe('Allow the microphone in Settings to record a voice note.');
  expect(store.canOpenMicSettings).toBe(true);

  jest.mocked(openAppSettings).mockResolvedValueOnce();
  await store.openMicSettings();
  expect(store.canOpenMicSettings).toBe(true);

  jest.mocked(openAppSettings).mockRejectedValueOnce(new Error('no settings app'));
  await store.openMicSettings();
  expect(store.sendError).toBe(
    "Couldn't open Settings. Allow the microphone there to record a voice note.",
  );
  expect(store.canOpenMicSettings).toBe(false);

  fakeRecording();
  await store.startRecording();
  expect(store.micBlocked).toBe(false);
});
