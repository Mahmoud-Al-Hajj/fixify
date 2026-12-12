import {
  AudioModule,
  AudioQuality,
  createAudioPlayer,
  IOSOutputFormat,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  type AudioMode,
  type RecordingOptions,
} from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { AppState } from 'react-native';

// The one expo-audio wrapper (docs/decisions.md "expo-audio"): plays a clip
// and records one. expo-audio is native: a build made before it was added
// fails on start, so the app needs a new dev build.

// The server refuses a voice note over this (fixify-server
// src/middlewares/upload.ts MAX_VOICE_NOTE_SECONDS), so recording stops here.
export const MAX_CLIP_SECONDS = 60;

// AAC in .m4a, mono, 44.1 kHz, 64 kbps set explicitly: the phone's default is
// about 130 kbps, close to the server's 1 MB cap at 60 s (docs/server-contract.md
// "Voice notes"). The iOS and web fields are required by the type only.
const CLIP_PRESET: RecordingOptions = {
  extension: '.m4a',
  sampleRate: 44_100,
  numberOfChannels: 1,
  bitRate: 64_000,
  android: { outputFormat: 'mpeg4', audioEncoder: 'aac' },
  ios: { outputFormat: IOSOutputFormat.MPEG4AAC, audioQuality: AudioQuality.HIGH },
  web: {},
};

// The audio mode for playing and recording. Every call names every field we
// rely on: on Android, setAudioModeAsync resets a field a call leaves out
// (expo/expo#52315), and a reset playsInSilentMode keeps a voice note silent
// while the ringer is on silent or vibrate. Silent mode mutes rings and
// notifications, not media the user taps to play (docs/decisions.md
// "expo-audio"). doNotMix pauses other apps' audio while a note plays.
const PLAYBACK_MODE: Partial<AudioMode> = {
  playsInSilentMode: true,
  interruptionMode: 'doNotMix',
};

// How often the elapsed time is read: the recorder sends no event for it.
const TICK_MS = 250;
const KEEP_AWAKE_TAG = 'voice-note';

// blocked: refused for good, only Settings can allow it (VN-C3b links there).
export type MicPermission = 'granted' | 'denied' | 'blocked';

export async function requestMicPermission(): Promise<MicPermission> {
  const permission = await requestRecordingPermissionsAsync();
  if (permission.granted) return 'granted';
  return permission.canAskAgain ? 'denied' : 'blocked';
}

export interface RecordedClip {
  // A file in the app's cache.
  uri: string;
  // As the recorder measured it; the server measures again.
  seconds: number;
}

export interface Recording {
  stop(): Promise<RecordedClip>;
  // Stops it and drops the clip. The file stays in the cache, which Android
  // clears; deleting it would need expo-file-system.
  cancel(): void;
}

// Why a recording ended without stop() or cancel(): the app left the screen
// (the power button, home, answering a call), the recorder reached its limit,
// or it failed.
export type RecordingStopReason = 'background' | 'finished' | 'error';

export interface RecordingHandlers {
  // The elapsed seconds, about four times a second.
  onTick: (seconds: number) => void;
  // At most once; the owner then calls stop() to keep what was recorded.
  onStopped: (reason: RecordingStopReason) => void;
}

// Starts recording at once. The screen stays on until it stops, so a phone
// left alone while someone talks doesn't lock and cut the recording.
export async function startRecording({ onTick, onStopped }: RecordingHandlers): Promise<Recording> {
  await setAudioModeAsync({ ...PLAYBACK_MODE, allowsRecording: true });
  const recorder = new AudioModule.AudioRecorder(CLIP_PRESET);
  try {
    await recorder.prepareToRecordAsync(CLIP_PRESET);
    recorder.record({ forDuration: MAX_CLIP_SECONDS });
  } catch (err) {
    recorder.release();
    throw err;
  }
  activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {
    // The screen may lock as usual (docs/decisions.md "Deliberate catches").
  });
  const timer = setInterval(() => onTick(recorder.getStatus().durationMillis / 1000), TICK_MS);
  let hasStopped = false;
  const report = (reason: RecordingStopReason) => {
    if (hasStopped) return;
    hasStopped = true;
    onStopped(reason);
  };
  const appState = AppState.addEventListener('change', (state) => {
    if (state !== 'active') report('background');
  });
  const status = recorder.addListener('recordingStatusUpdate', ({ hasError, isFinished }) => {
    if (hasError) report('error');
    else if (isFinished) report('finished');
  });
  // Removed before our own stop, so it never reports itself.
  const finish = () => {
    hasStopped = true;
    appState.remove();
    status.remove();
    clearInterval(timer);
    deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {
      // Already off (docs/decisions.md "Deliberate catches").
    });
  };
  return {
    stop: async () => {
      finish();
      // Read before stopping: a stopped recorder reports no duration.
      const seconds = recorder.getStatus().durationMillis / 1000;
      try {
        await recorder.stop();
        const { uri } = recorder;
        if (uri === null) throw new Error('The recorder kept no file');
        return { uri, seconds };
      } finally {
        recorder.release();
      }
    },
    cancel: () => {
      finish();
      recorder
        .stop()
        .catch(() => {
          // A clip being thrown away (docs/decisions.md "Deliberate catches").
        })
        .finally(() => recorder.release());
    },
  };
}

// What a clip reports while it loads and plays, in seconds.
export interface ClipStatus {
  currentTime: number;
  duration: number;
  playing: boolean;
  isLoaded: boolean;
  didJustFinish: boolean;
  // Set when the clip can't load or play (a 404, a broken file, no network).
  error: string | null;
}

export interface ClipPlayer {
  play(): void;
  pause(): void;
  // Stops it and frees the native player; no status arrives after this.
  release(): void;
}

// Called before a clip opens, so a recording's mode never carries over.
export async function prepareToPlay(): Promise<void> {
  await setAudioModeAsync(PLAYBACK_MODE);
}

// A remote clip with its headers (the bearer token), streamed, not downloaded.
// Throws when the native player can't be created.
export function openClip(
  source: { uri: string; headers: Record<string, string> },
  onStatus: (status: ClipStatus) => void,
): ClipPlayer {
  const player = createAudioPlayer(source);
  const subscription = player.addListener('playbackStatusUpdate', (status) => {
    onStatus({
      currentTime: status.currentTime,
      duration: status.duration,
      playing: status.playing,
      isLoaded: status.isLoaded,
      didJustFinish: status.didJustFinish,
      error: status.error ?? null,
    });
  });
  return {
    play: () => player.play(),
    pause: () => player.pause(),
    release: () => {
      subscription.remove();
      player.remove();
    },
  };
}
