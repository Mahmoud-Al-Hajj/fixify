import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';

import type { IntakeMessage } from '@/api/intake';
import { AudioPlayback, CLIP_LOAD_TIMEOUT_MS } from '@/helpers/AudioPlayback';
import { openClip, type ClipPlayer, type ClipStatus } from '@/lib/audio';

jest.mock('@/lib/audio', () => ({ openClip: jest.fn() }));

const openMock = jest.mocked(openClip);

interface FakeClip {
  player: { play: jest.Mock; pause: jest.Mock; release: jest.Mock };
  emit: (status: Partial<ClipStatus>) => void;
}

const clips: FakeClip[] = [];
const source = () => ({ uri: 'https://api/clip', headers: { Authorization: 'Bearer t' } });

beforeEach(() => {
  jest.useFakeTimers();
  clips.length = 0;
  openMock.mockReset();
  openMock.mockImplementation((_source, onStatus) => {
    const player = { play: jest.fn(), pause: jest.fn(), release: jest.fn() };
    clips.push({
      player,
      emit: (status) =>
        onStatus({
          currentTime: 0,
          duration: 42,
          playing: true,
          isLoaded: true,
          didJustFinish: false,
          error: null,
          ...status,
        }),
    });
    return player as ClipPlayer;
  });
});

afterEach(() => {
  jest.useRealTimers();
});

test('an untouched note shows its length and offers to play it', () => {
  const note = new AudioPlayback().noteFor('1', 42, source);
  expect(note).toMatchObject({
    state: 'idle',
    progress: 0,
    label: '0:42',
    accessibilityLabel: 'Play voice note, 42 seconds',
  });
});

test("a message's note is keyed by its id and opens its own clip; none without audio", () => {
  const playback = new AudioPlayback();
  const message: IntakeMessage = {
    id: 3,
    sender: 'customer',
    body: null,
    createdAt: '2026-11-06T09:01:00.000',
    photos: [],
    audio: { url: '/intake-sessions/s-1/messages/3/audio', seconds: 12 },
  };
  const sourceFor = jest.fn((url: string) => ({ uri: url, headers: {} }));

  expect(playback.noteForMessage({ ...message, audio: null }, sourceFor)).toBeNull();
  playback.noteForMessage(message, sourceFor)?.onToggle();

  expect(sourceFor).toHaveBeenCalledWith('/intake-sessions/s-1/messages/3/audio');
  expect(playback.playingKey).toBe('3');
  expect(playback.noteFor('3', 12, source).state).toBe('loading');
});

test('a tap loads the clip, then it plays with its position', () => {
  const playback = new AudioPlayback();
  playback.noteFor('1', 42, source).onToggle();
  expect(clips[0].player.play).toHaveBeenCalled();
  expect(playback.noteFor('1', 42, source).state).toBe('loading');

  clips[0].emit({ currentTime: 12, duration: 42 });
  expect(playback.noteFor('1', 42, source)).toMatchObject({
    state: 'playing',
    label: '0:12 / 0:42',
    accessibilityLabel: 'Pause voice note',
  });
  expect(playback.noteFor('1', 42, source).progress).toBeCloseTo(12 / 42);
});

test('a second tap pauses and a third resumes', () => {
  const playback = new AudioPlayback();
  playback.toggle('1', source);
  clips[0].emit({ currentTime: 5 });
  playback.toggle('1', source);
  expect(clips[0].player.pause).toHaveBeenCalled();
  expect(playback.noteFor('1', 42, source).state).toBe('paused');
  playback.toggle('1', source);
  expect(clips[0].player.play).toHaveBeenCalledTimes(2);
  expect(playback.noteFor('1', 42, source).state).toBe('playing');
});

test("another note stops the first, and the first one's late status is ignored", () => {
  const playback = new AudioPlayback();
  playback.toggle('1', source);
  playback.toggle('2', source);
  expect(clips[0].player.release).toHaveBeenCalled();
  clips[0].emit({ currentTime: 30 });
  expect(playback.noteFor('1', 42, source).state).toBe('idle');
  expect(playback.noteFor('2', 42, source).state).toBe('loading');
});

test('a finished note goes back to the start', () => {
  const playback = new AudioPlayback();
  playback.toggle('1', source);
  clips[0].emit({ currentTime: 20 });
  clips[0].emit({ currentTime: 42, didJustFinish: true, playing: false });
  expect(clips[0].player.release).toHaveBeenCalled();
  expect(playback.noteFor('1', 42, source)).toMatchObject({ state: 'idle', label: '0:42' });
});

test('a clip that fails to load is unavailable until reset', () => {
  const playback = new AudioPlayback();
  playback.toggle('1', source);
  clips[0].emit({ isLoaded: false, error: 'Response code: 404' });
  expect(playback.noteFor('1', 42, source).state).toBe('unavailable');
  playback.reset();
  expect(playback.noteFor('1', 42, source).state).toBe('idle');
});

test('a clip that never loads is unavailable after the timeout', () => {
  const playback = new AudioPlayback();
  playback.toggle('1', source);
  jest.advanceTimersByTime(CLIP_LOAD_TIMEOUT_MS - 1);
  expect(playback.noteFor('1', 42, source).state).toBe('loading');
  jest.advanceTimersByTime(1);
  expect(playback.noteFor('1', 42, source).state).toBe('unavailable');
  expect(clips[0].player.release).toHaveBeenCalled();
});

test('a loaded clip is not timed out', () => {
  const playback = new AudioPlayback();
  playback.toggle('1', source);
  clips[0].emit({ currentTime: 1 });
  jest.advanceTimersByTime(CLIP_LOAD_TIMEOUT_MS);
  expect(playback.noteFor('1', 42, source).state).toBe('playing');
});

test('a player that cannot be created marks the note unavailable', () => {
  openMock.mockImplementationOnce(() => {
    throw new Error('no native module');
  });
  const playback = new AudioPlayback();
  playback.toggle('1', source);
  expect(playback.noteFor('1', 42, source).state).toBe('unavailable');
});

test('stop releases the player and keeps unavailable notes', () => {
  const playback = new AudioPlayback();
  playback.toggle('1', source);
  clips[0].emit({ isLoaded: false, error: 'gone' });
  playback.toggle('2', source);
  playback.stop();
  expect(clips[1].player.release).toHaveBeenCalled();
  expect(playback.noteFor('1', 42, source).state).toBe('unavailable');
  expect(playback.noteFor('2', 42, source).state).toBe('idle');
});
