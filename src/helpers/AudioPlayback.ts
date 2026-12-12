import { makeAutoObservable, observable, runInAction } from 'mobx';

import type { IntakeMessage } from '@/api/intake';
import type { VoiceNoteView } from '@/components/ui/VoiceNote';
import { openClip, prepareToPlay, type ClipPlayer, type ClipStatus } from '@/lib/audio';
import { formatClipLength, spokenClipLength } from '@/lib/intakeText';

type ClipSource = { uri: string; headers: Record<string, string> };

// A clip that hasn't loaded by then is shown as unavailable, not as a spinner
// that never ends (the button takes no presses while it loads).
export const CLIP_LOAD_TIMEOUT_MS = 15_000;

// Voice notes played on one screen, one at a time. A clip that fails to load
// (a 404, a broken file, no network, too slow) is marked unavailable until
// reset; its owner resets on blur and on sign-out, so coming back tries again.
export class AudioPlayback {
  playingKey: string | null = null;
  isLoaded = false;
  isPlaying = false;
  currentTime = 0;
  duration = 0;
  readonly unavailableKeys = observable.set<string>();
  private player: ClipPlayer | null = null;
  private loadTimer: ReturnType<typeof setTimeout> | null = null;
  // Only the current clip's status may write.
  private clipSeq = 0;

  constructor() {
    makeAutoObservable<this, 'player' | 'loadTimer' | 'clipSeq'>(
      this,
      { player: false, loadTimer: false, clipSeq: false },
      { autoBind: true },
    );
  }

  // Plays or pauses the clip under key; another clip playing stops first.
  // source is called only here, so the token is never kept. The button
  // changes only when the player's status says so: a play the player ignored
  // must not look like one playing.
  async toggle(key: string, source: () => ClipSource): Promise<void> {
    if (key === this.playingKey) {
      if (this.player === null || !this.isLoaded) return;
      if (this.isPlaying) this.player.pause();
      else this.player.play();
      return;
    }
    this.stop();
    const seq = this.clipSeq;
    this.playingKey = key;
    try {
      await prepareToPlay();
    } catch {
      runInAction(() => {
        if (seq === this.clipSeq) this.fail(key);
      });
      return;
    }
    // Another tap, a blur or a sign-out came while the mode was set.
    if (seq !== this.clipSeq) return;
    runInAction(() => {
      try {
        this.player = openClip(source(), (status) => this.onStatus(seq, status));
        this.player.play();
      } catch {
        this.fail(key);
        return;
      }
      this.loadTimer = setTimeout(() => this.onLoadTimeout(seq), CLIP_LOAD_TIMEOUT_MS);
    });
  }

  stop(): void {
    this.clipSeq++;
    if (this.loadTimer !== null) clearTimeout(this.loadTimer);
    this.loadTimer = null;
    this.player?.release();
    this.player = null;
    this.playingKey = null;
    this.isLoaded = false;
    this.isPlaying = false;
    this.currentTime = 0;
    this.duration = 0;
  }

  reset(): void {
    this.stop();
    this.unavailableKeys.clear();
  }

  // What a voice note shows; seconds is the server's length.
  noteFor(key: string, seconds: number, source: () => ClipSource): VoiceNoteView {
    const total = formatClipLength(seconds);
    const isCurrent = key === this.playingKey;
    const state = this.unavailableKeys.has(key)
      ? 'unavailable'
      : !isCurrent
        ? 'idle'
        : !this.isLoaded
          ? 'loading'
          : this.isPlaying
            ? 'playing'
            : 'paused';
    const started = state === 'playing' || state === 'paused';
    const length = this.duration > 0 ? this.duration : seconds;
    return {
      state,
      progress: started ? Math.min(1, this.currentTime / length) : 0,
      label: started ? `${formatClipLength(this.currentTime)} / ${total}` : total,
      accessibilityLabel:
        state === 'playing' ? 'Pause voice note' : `Play voice note, ${spokenClipLength(seconds)}`,
      onToggle: () => void this.toggle(key, source),
    };
  }

  // A message's voice note, keyed by its id, or null when it has none. source
  // turns the clip's url into its authorised source (the store's api/ call).
  noteForMessage(
    message: IntakeMessage,
    source: (url: string) => ClipSource,
  ): VoiceNoteView | null {
    const { audio } = message;
    if (!audio) return null;
    return this.noteFor(String(message.id), audio.seconds, () => source(audio.url));
  }

  private onStatus(seq: number, status: ClipStatus): void {
    if (seq !== this.clipSeq || this.playingKey === null) return;
    if (status.error !== null) {
      this.fail(this.playingKey);
      return;
    }
    if (status.didJustFinish) {
      this.stop();
      return;
    }
    if (status.isLoaded && this.loadTimer !== null) {
      clearTimeout(this.loadTimer);
      this.loadTimer = null;
    }
    this.isLoaded = status.isLoaded;
    this.isPlaying = status.playing;
    this.currentTime = status.currentTime;
    this.duration = status.duration;
  }

  private onLoadTimeout(seq: number): void {
    if (seq !== this.clipSeq || this.playingKey === null || this.isLoaded) return;
    this.fail(this.playingKey);
  }

  private fail(key: string): void {
    this.stop();
    this.unavailableKeys.add(key);
  }
}
