import { createAudioPlayer } from 'expo-audio';

// The one expo-audio wrapper (docs/decisions.md "expo-audio"). This half plays
// a clip; the recorder comes with VN-C3a. expo-audio is native: a build made
// before it was added fails on start, so the app needs a new dev build.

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
