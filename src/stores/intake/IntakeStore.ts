import { makeAutoObservable, runInAction } from 'mobx';

import {
  addIntakeMessage,
  createIntakeSession,
  getIntakeSession,
  intakeAudioSource,
  intakePhotoSource,
  SESSION_ALREADY_BOOKED_CODE,
  SESSION_VOICE_CAP_REACHED_CODE,
  startIntakeAnalysis,
  type CustomerTurn,
  type IntakeDiagnosis,
  type IntakeMessage,
} from '@/api/intake';
import type { VoiceNoteView } from '@/components/ui/VoiceNote';
import { AudioPlayback } from '@/helpers/AudioPlayback';
import { announce } from '@/lib/announce';
import { ApiError, toUserMessage, VALIDATION_FAILED_CODE } from '@/lib/apiClient';
import {
  MAX_CLIP_SECONDS,
  requestMicPermission,
  startRecording,
  type RecordedClip,
  type Recording,
  type RecordingStopReason,
} from '@/lib/audio';
import { confidenceAsk, confidenceLine } from '@/lib/confidence';
import { isWellFormedDiagnosis, observationViews, type ObservationView } from '@/lib/diagnosis';
import { confirmHaptic, recordingHaptic } from '@/lib/haptics';
import { formatClipLength, readingLine, spokenClipLength } from '@/lib/intakeText';
import { openAppSettings } from '@/lib/links';
import { AI_STATUS, MESSAGE_SENDER, type AiStatus } from '@/lib/enums';
import { compressPhoto, pickFromLibrary, takeWithCamera, type PickResult } from '@/lib/photos';
import { DEFAULT_JOB_MINUTES, type SessionBooking } from '@/lib/sessionBooking';
import { getItem, removeItem, setItem } from '@/lib/storage';
import { authStore } from '@/stores/auth/AuthStore';

// The unbooked conversation's id, kept so it survives the app closing.
const SESSION_KEY = 'intake.sessionId';

// Refusal codes the store acts on: fixify-server src/constants/errors.ts ERROR_CODE.
// NOT_FOUND: a session that is gone or another customer's
// (src/libraries/intake.ts loadOwnSession).
const NOT_FOUND_CODE = 'NOT_FOUND';
const ANALYSIS_PENDING_CODE = 'ANALYSIS_PENDING';
const ANALYSIS_CAP_REACHED_CODE = 'ANALYSIS_CAP_REACHED';
const AI_NOT_CONFIGURED_CODE = 'AI_NOT_CONFIGURED';

// The one sanctioned poll (CLAUDE.md "Staying up to date"): every 2 s while
// the chat is focused, given up 60 s after the analysis started.
const POLL_INTERVAL_MS = 2_000;
const ANALYSIS_DEADLINE_MS = 60_000;
// Past the "10–20 seconds" the screen promises.
const SLOW_ANALYSIS_MS = 25_000;

// What the chat shows for the analysis. noTrade: a diagnosis with no trade
// that fits. failed also covers a pending analysis past the deadline, and a
// done one whose diagnosis the server could no longer read.
export type AnalysisView = 'none' | 'pending' | 'done' | 'noTrade' | 'failed';

function hasCode(err: unknown, code: string): boolean {
  return err instanceof ApiError && err.code === code;
}

// Limits mirror fixify-server: the text is trimmed and at most 2000
// characters (src/routes/intake.schema.ts customerTurnSchema), at most 5
// photos per message (src/middlewares/upload.ts MAX_PHOTOS) and 20 per session
// (src/libraries/intake.ts MAX_PHOTOS_PER_SESSION).
const MAX_TEXT_LENGTH = 2000;
const MAX_PHOTOS_PER_MESSAGE = 5;
const MAX_PHOTOS_PER_SESSION = 20;
// src/libraries/intake.ts MAX_VOICE_NOTES_PER_SESSION.
const MAX_VOICE_NOTES_PER_SESSION = 3;

// A server before voice notes leaves audio out: read as none.
function hasVoiceNote(message: IntakeMessage): boolean {
  return (message.audio ?? null) !== null;
}

const CAMERA_DENIED_MESSAGE = 'Allow camera access in Settings to take a photo.';
const PHOTO_FAILED_MESSAGE = "We couldn't add a photo. Try again.";
const MIC_DENIED_MESSAGE = 'Allow the microphone to record a voice note.';
const MIC_BLOCKED_MESSAGE = 'Allow the microphone in Settings to record a voice note.';
const SETTINGS_FAILED_MESSAGE =
  "Couldn't open Settings. Allow the microphone there to record a voice note.";
const RECORDING_STOPPED_MESSAGE = 'Recording stopped.';
const TOO_SHORT_MESSAGE = 'Too short to send. Tap the mic and talk.';
// Shorter than this holds no word; the server would store it as 1 s.
const MIN_CLIP_SECONDS = 1;
const RECORD_FAILED_MESSAGE = "We couldn't record. Try again.";
const CLIP_FAILED_MESSAGE = "We couldn't keep that voice note. Record it again.";
// A turn with a clip that the server refused. Its 400s don't say which part
// failed (the text, a photo or the clip), so only a 413 with no photos is
// blamed on the clip (fixify-server src/middlewares/upload.ts).
const CLIP_TOO_LARGE_MESSAGE = 'That voice note is too large. Record a shorter one.';
const TURN_TOO_LARGE_MESSAGE =
  'That message is too large. Try fewer photos or a shorter voice note.';
const TURN_REFUSED_MESSAGE = "That message couldn't be sent. Try again.";
const VOICE_CAP_MESSAGE = `This problem already has ${MAX_VOICE_NOTES_PER_SESSION} voice notes.`;
const PAYLOAD_TOO_LARGE_STATUS = 413;

// The draft clip's key in the playback; sent messages are keyed by their id.
const DRAFT_CLIP_KEY = 'draft';

// What a failed send says; a turn without a clip keeps the usual wording.
function sendErrorMessage(err: unknown, turn: CustomerTurn): string {
  if (turn.audioUri === null || !(err instanceof ApiError)) return toUserMessage(err);
  if (err.status === PAYLOAD_TOO_LARGE_STATUS) {
    return turn.photoUris.length === 0 ? CLIP_TOO_LARGE_MESSAGE : TURN_TOO_LARGE_MESSAGE;
  }
  if (err.code === SESSION_VOICE_CAP_REACHED_CODE) return VOICE_CAP_MESSAGE;
  if (err.code === VALIDATION_FAILED_CODE) return TURN_REFUSED_MESSAGE;
  return toUserMessage(err);
}

// A compressed photo waiting in the composer; key identifies it for removal.
export interface DraftPhoto {
  key: string;
  uri: string;
}

// The customer's intake conversation: the session, its messages as the server
// returned them, and the turn being composed. The session's id is also kept on
// the device, so the conversation comes back after the app closes (the server
// has no way to list a customer's sessions). User-scoped, so it is cleared,
// with the kept id, on sign-out.
export class IntakeStore {
  sessionId: string | null = null;
  messages: IntakeMessage[] = [];
  // The voice notes in the conversation, one playing at a time.
  readonly playback = new AudioPlayback();
  // Whether messages reflect the server since the session was created.
  hasLoaded = false;
  isLoading = false;
  loadError: string | null = null;
  draftText = '';
  draftPhotos: DraftPhoto[] = [];
  isAddingPhotos = false;
  // The Add photos sheet: take a photo or choose from the gallery.
  isChoosingPhotoSource = false;
  // A voice note being recorded: its length so far, in seconds.
  recordingSeconds: number | null = null;
  isStartingRecording = false;
  // The recorded clip waiting in the composer, sent with the next message.
  draftAudio: RecordedClip | null = null;
  // Why the last recording ended without the customer stopping it.
  recordingNotice: string | null = null;
  // The microphone was refused for good; Settings can still allow it.
  micBlocked = false;
  isSending = false;
  // A failed send or photo; the draft is kept.
  sendError: string | null = null;
  // The analysis, as the last GET (or the 202) reported it.
  aiStatus: AiStatus = AI_STATUS.NONE;
  diagnosis: IntakeDiagnosis | null = null;
  // The diagnosis arrived while the screen waited on it, so its observations
  // are revealed one at a time; a session reopened already diagnosed shows
  // them at once. Cleared on leaving the screen.
  justDiagnosed = false;
  // The request booked from this session; the server then refuses new turns
  // and analyses.
  requestId: string | null = null;
  // A SESSION_ALREADY_BOOKED refusal, which can arrive before a GET shows it.
  bookedRefused = false;
  isStarting = false;
  analysisError: string | null = null;
  // Learnt only from the 429: GET doesn't return the attempt count.
  capReached = false;
  analysisTimedOut = false;
  // Pending past SLOW_ANALYSIS_MS: the wait says so rather than sitting still.
  analysisIsSlow = false;
  // The server has no AI configured (503): the customer picks the trade.
  aiUnavailable = false;
  isChoosingTrade = false;
  // Each bumped by reset, so nothing in flight lands afterwards.
  private loadSeq = 0;
  private sendSeq = 0;
  private pickSeq = 0;
  private startSeq = 0;
  private photoKeySeq = 0;
  private recordSeq = 0;
  private recording: Recording | null = null;
  // When the analysis being followed started; the deadline counts from here.
  private analysisStartedAt: number | null = null;
  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  private isFocused = false;
  // The kept id is read once, on the first focus with no session.
  private hasRestored = false;

  constructor() {
    makeAutoObservable<
      this,
      | 'loadSeq'
      | 'sendSeq'
      | 'pickSeq'
      | 'startSeq'
      | 'photoKeySeq'
      | 'recordSeq'
      | 'recording'
      | 'analysisStartedAt'
      | 'pollTimer'
      | 'isFocused'
      | 'hasRestored'
    >(this, {
      loadSeq: false,
      sendSeq: false,
      pickSeq: false,
      startSeq: false,
      photoKeySeq: false,
      recordSeq: false,
      recording: false,
      analysisStartedAt: false,
      pollTimer: false,
      isFocused: false,
      hasRestored: false,
      photoSource: false,
    });
  }

  // A sent photo's image source, built on each render so the token is never
  // kept here.
  photoSource(url: string): { uri: string; headers: Record<string, string> } {
    return intakePhotoSource(url);
  }

  // A message's voice note, or null when it has none.
  voiceNoteFor(message: IntakeMessage): VoiceNoteView | null {
    const { audio } = message;
    if (!audio) return null;
    return this.playback.noteFor(String(message.id), audio.seconds, () =>
      intakeAudioSource(audio.url),
    );
  }

  // Before the first send, or once the conversation has loaded. Until then
  // the session's photo count isn't known and a new turn would be appended to
  // a list that isn't there. The server also refuses turns while an analysis
  // runs and once the session is booked.
  get isReady(): boolean {
    return (
      (this.sessionId === null || this.hasLoaded) &&
      this.aiStatus !== AI_STATUS.PENDING &&
      !this.isBooked
    );
  }

  get isBooked(): boolean {
    return this.requestId !== null || this.bookedRefused;
  }

  // A conversation the customer can leave for a new problem; a booked one
  // has its own way to start the next.
  get canStartOver(): boolean {
    return this.sessionId !== null && !this.isBooked;
  }

  // What the AI noticed, each with where in the customer's photos it was
  // seen, when it was.
  get observations(): ObservationView[] {
    if (this.diagnosis === null) return [];
    return observationViews(
      this.diagnosis,
      this.messages.flatMap(({ photos }) => photos),
    );
  }

  // The customer described the problem in text or a voice note, which the
  // server needs before it diagnoses or books (fixify-server S3).
  get hasCustomerWords(): boolean {
    return this.messages.some(
      (message) =>
        message.sender === MESSAGE_SENDER.CUSTOMER &&
        (message.body !== null || hasVoiceNote(message)),
    );
  }

  get sessionVoiceNoteCount(): number {
    return this.messages.filter(hasVoiceNote).length;
  }

  // The customer wrote since the last diagnosis, so running it again can
  // change the answer. Failed runs write no AI message.
  get hasNewDetails(): boolean {
    let lastAi = -1;
    let lastCustomer = -1;
    this.messages.forEach((message, index) => {
      if (message.sender === MESSAGE_SENDER.CUSTOMER) lastCustomer = index;
      else lastAi = index;
    });
    return lastCustomer > lastAi;
  }

  get analysisView(): AnalysisView {
    switch (this.aiStatus) {
      case AI_STATUS.NONE:
        return 'none';
      case AI_STATUS.PENDING:
        return this.analysisTimedOut ? 'failed' : 'pending';
      case AI_STATUS.DONE:
        if (this.diagnosis === null) return 'failed';
        return this.diagnosis.categoryId === null ? 'noTrade' : 'done';
      case AI_STATUS.FAILED:
        return 'failed';
    }
  }

  // Get diagnosis, Diagnose again and Try again. After a result, only when
  // there is something new to read; never past the cap.
  get canStartAnalysis(): boolean {
    const view = this.analysisView;
    return (
      this.sessionId !== null &&
      this.hasLoaded &&
      this.hasCustomerWords &&
      !this.isBooked &&
      !this.capReached &&
      !this.isStarting &&
      !this.isSending &&
      view !== 'pending' &&
      (view === 'none' || view === 'failed' || this.hasNewDetails)
    );
  }

  // Why Get diagnosis or Diagnose again is off, when the customer can fix it.
  // Null while busy, at the cap or after an error, which say why themselves.
  get analysisHint(): string | null {
    if (
      this.sessionId === null ||
      !this.hasLoaded ||
      this.isBooked ||
      this.capReached ||
      this.isStarting ||
      this.isSending ||
      this.analysisError !== null
    ) {
      return null;
    }
    const view = this.analysisView;
    if (view === 'none' && !this.hasCustomerWords) {
      return 'Send a message or a voice note about the problem first.';
    }
    // A nudge, not a block: the diagnosis runs without one.
    if (view === 'none' && this.sessionPhotoCount + this.draftPhotos.length === 0) {
      return 'A photo would help the provider.';
    }
    if ((view === 'done' || view === 'noTrade') && !this.hasNewDetails) {
      return 'Send a photo or more detail, then diagnose again.';
    }
    return null;
  }

  // What the AI reads while it diagnoses: the customer's messages with text,
  // every photo and every voice note in the session.
  get analysisReadingLine(): string {
    const sent = this.messages.filter((message) => message.sender === MESSAGE_SENDER.CUSTOMER);
    const texts = sent.filter((message) => message.body !== null).length;
    const photos = sent.reduce((total, message) => total + message.photos.length, 0);
    return readingLine(texts, photos, this.sessionVoiceNoteCount);
  }

  // The empty conversation's opening lines, until the customer starts a draft.
  get showsStarters(): boolean {
    return (
      this.draftText.trim() === '' &&
      this.draftPhotos.length === 0 &&
      this.draftAudio === null &&
      !this.isRecording
    );
  }

  // How sure the diagnosis is, in words; diagnosing again is offered only
  // before the server's cap.
  get diagnosisGuidance(): string | null {
    if (this.diagnosis === null) return null;
    return confidenceLine(this.diagnosis.confidence, !this.capReached);
  }

  // The ask for a close-up or more detail under a medium or low read, as its
  // own bubble. Null when the server's ask is already in the AI's message
  // (fixify-server src/libraries/ai/diagnosis-schema.ts aiMessageBody).
  get diagnosisAsk(): string | null {
    if (this.diagnosis === null || this.diagnosis.missingInfo !== null) return null;
    return confidenceAsk(this.diagnosis.confidence, !this.capReached);
  }

  // The close-up and more-detail quick replies: whenever the AI asks, in its
  // message or in the bubble, and can still diagnose again.
  get showsAskReplies(): boolean {
    if (this.diagnosis === null || this.capReached) return false;
    return this.diagnosis.missingInfo !== null || this.diagnosisAsk !== null;
  }

  // The server books a session only once it has the customer's words.
  get canChooseTrade(): boolean {
    return this.sessionId !== null && this.hasLoaded && this.hasCustomerWords && !this.isBooked;
  }

  // The trade the diagnosis suggests; null without a usable diagnosis.
  get diagnosedTrade(): number | null {
    return this.analysisView === 'done' ? (this.diagnosis?.categoryId ?? null) : null;
  }

  // Booking this session in a trade: the diagnosed length when the customer
  // kept the diagnosed trade, otherwise the default, as the server records it
  // (fixify-server src/libraries/booking-from-session.ts deriveBookingFields).
  bookingFor(categoryId: number): SessionBooking | null {
    if (this.sessionId === null || !this.canChooseTrade) return null;
    const { diagnosis } = this;
    const kept = diagnosis !== null && this.diagnosedTrade === categoryId;
    return {
      intakeSessionId: this.sessionId,
      durationMinutes: kept ? diagnosis.durationMinutes : DEFAULT_JOB_MINUTES,
      isUrgent: kept && diagnosis.isUrgent,
    };
  }

  openTradePicker(): void {
    this.isChoosingTrade = true;
  }

  closeTradePicker(): void {
    this.isChoosingTrade = false;
  }

  get sessionPhotoCount(): number {
    return this.messages.reduce((count, message) => count + message.photos.length, 0);
  }

  get photosLeft(): number {
    const draft = this.draftPhotos.length;
    return Math.max(
      0,
      Math.min(
        MAX_PHOTOS_PER_MESSAGE - draft,
        MAX_PHOTOS_PER_SESSION - this.sessionPhotoCount - draft,
      ),
    );
  }

  get canAddPhotos(): boolean {
    return this.isReady && this.photosLeft > 0 && !this.isAddingPhotos && !this.isSending;
  }

  // Why the photo buttons are off once a limit is reached; null while busy.
  get photoHint(): string | null {
    if (!this.isReady || this.isAddingPhotos || this.isSending) return null;
    const draft = this.draftPhotos.length;
    if (this.sessionPhotoCount + draft >= MAX_PHOTOS_PER_SESSION) {
      return `This problem already has ${MAX_PHOTOS_PER_SESSION} photos.`;
    }
    if (draft >= MAX_PHOTOS_PER_MESSAGE) {
      return `Up to ${MAX_PHOTOS_PER_MESSAGE} photos per message.`;
    }
    return null;
  }

  get textError(): string | undefined {
    return this.draftText.trim().length > MAX_TEXT_LENGTH
      ? `Message must be ${MAX_TEXT_LENGTH} characters or fewer`
      : undefined;
  }

  get canSend(): boolean {
    const hasContent =
      this.draftText.trim() !== '' || this.draftPhotos.length > 0 || this.draftAudio !== null;
    return (
      this.isReady &&
      hasContent &&
      this.textError === undefined &&
      !this.isSending &&
      !this.isAddingPhotos &&
      !this.isRecording &&
      !this.isStartingRecording
    );
  }

  get isRecording(): boolean {
    return this.recordingSeconds !== null;
  }

  // One clip per message, MAX_VOICE_NOTES_PER_SESSION per problem.
  get canRecord(): boolean {
    return (
      this.isReady &&
      this.draftAudio === null &&
      this.sessionVoiceNoteCount < MAX_VOICE_NOTES_PER_SESSION &&
      !this.isRecording &&
      !this.isStartingRecording &&
      !this.isSending &&
      !this.isAddingPhotos
    );
  }

  // Why the last recording ended on its own, or why the mic is off once the
  // session's cap is reached; null while busy.
  get voiceHint(): string | null {
    if (this.recordingNotice !== null) return this.recordingNotice;
    if (!this.isReady || this.isSending || this.isRecording) return null;
    return this.sessionVoiceNoteCount >= MAX_VOICE_NOTES_PER_SESSION ? VOICE_CAP_MESSAGE : null;
  }

  // The recording row: "0:12 / 1:00" and how far toward the limit.
  get recordingView(): { label: string; progress: number } | null {
    const seconds = this.recordingSeconds;
    if (seconds === null) return null;
    return {
      label: `${formatClipLength(seconds)} / ${formatClipLength(MAX_CLIP_SECONDS)}`,
      progress: Math.min(1, seconds / MAX_CLIP_SECONDS),
    };
  }

  // The draft clip, played from its file like a sent one.
  get draftVoiceNote(): VoiceNoteView | null {
    const clip = this.draftAudio;
    if (clip === null) return null;
    return this.playback.noteFor(DRAFT_CLIP_KEY, Math.max(1, Math.round(clip.seconds)), () => ({
      uri: clip.uri,
      headers: {},
    }));
  }

  // For an inverted list, which keeps the newest message at the bottom.
  get messagesNewestFirst(): IntakeMessage[] {
    return this.messages.slice().reverse();
  }

  setDraftText(value: string): void {
    this.draftText = value;
  }

  removePhoto(key: string): void {
    if (this.isSending) return;
    this.draftPhotos = this.draftPhotos.filter((photo) => photo.key !== key);
  }

  openPhotoChooser(): void {
    if (!this.canAddPhotos) return;
    this.isChoosingPhotoSource = true;
  }

  closePhotoChooser(): void {
    this.isChoosingPhotoSource = false;
  }

  addFromLibrary(): Promise<void> {
    return this.addPhotos(() => pickFromLibrary(this.photosLeft));
  }

  addFromCamera(): Promise<void> {
    return this.addPhotos(takeWithCamera);
  }

  // Asks for the microphone on the first tap, then records; a clip that is
  // playing stops first.
  async startRecording(): Promise<void> {
    if (!this.canRecord) return;
    const seq = ++this.recordSeq;
    this.isStartingRecording = true;
    this.sendError = null;
    this.recordingNotice = null;
    this.micBlocked = false;
    this.playback.stop();
    try {
      const permission = await requestMicPermission();
      if (seq !== this.recordSeq) return;
      if (permission !== 'granted') {
        runInAction(() => {
          // Refused for good: only Settings can allow it now.
          this.micBlocked = permission === 'blocked';
          this.sendError = this.micBlocked ? MIC_BLOCKED_MESSAGE : MIC_DENIED_MESSAGE;
        });
        return;
      }
      const recording = await startRecording({
        onTick: (seconds) => this.onRecordingTick(seq, seconds),
        onStopped: (reason) => this.onRecordingStopped(seq, reason),
      });
      if (seq !== this.recordSeq) {
        recording.cancel();
        return;
      }
      runInAction(() => {
        this.recording = recording;
        this.recordingSeconds = 0;
      });
      recordingHaptic(true);
      announce('Recording');
    } catch {
      if (seq !== this.recordSeq) return;
      runInAction(() => {
        this.sendError = RECORD_FAILED_MESSAGE;
      });
    } finally {
      if (seq === this.recordSeq) {
        runInAction(() => {
          this.isStartingRecording = false;
        });
      }
    }
  }

  // The recording becomes the draft clip; at the limit it stops by itself.
  // notice says why it stopped when the customer didn't stop it. A clip too
  // short to hold a word is dropped.
  async stopRecording(notice: string | null = null): Promise<void> {
    const { recording } = this;
    if (recording === null) return;
    const seq = ++this.recordSeq;
    this.recording = null;
    try {
      const clip = await recording.stop();
      if (seq !== this.recordSeq) return;
      const isTooShort = clip.seconds < MIN_CLIP_SECONDS;
      runInAction(() => {
        if (!isTooShort) this.draftAudio = clip;
        this.recordingNotice = isTooShort ? TOO_SHORT_MESSAGE : notice;
      });
      if (isTooShort) {
        announce(TOO_SHORT_MESSAGE);
        return;
      }
      recordingHaptic(false);
      announce(
        [notice, `Voice note recorded, ${spokenClipLength(clip.seconds)}`]
          .filter((part) => part !== null)
          .join(' '),
      );
    } catch {
      if (seq !== this.recordSeq) return;
      runInAction(() => {
        this.sendError = CLIP_FAILED_MESSAGE;
      });
    } finally {
      if (seq === this.recordSeq) {
        runInAction(() => {
          this.recordingSeconds = null;
        });
      }
    }
  }

  // Discard: nothing is kept.
  cancelRecording(): void {
    const { recording } = this;
    this.recordSeq++;
    this.recording = null;
    this.recordingSeconds = null;
    this.isStartingRecording = false;
    recording?.cancel();
  }

  removeVoiceNote(): void {
    if (this.isSending) return;
    if (this.playback.playingKey === DRAFT_CLIP_KEY) this.playback.stop();
    this.draftAudio = null;
    this.recordingNotice = null;
  }

  // The link under a microphone refused for good, while that is the error shown.
  get canOpenMicSettings(): boolean {
    return (
      this.micBlocked && this.textError === undefined && this.sendError === MIC_BLOCKED_MESSAGE
    );
  }

  async openMicSettings(): Promise<void> {
    try {
      await openAppSettings();
    } catch {
      runInAction(() => {
        this.sendError = SETTINGS_FAILED_MESSAGE;
      });
    }
  }

  private onRecordingTick(seq: number, seconds: number): void {
    if (seq !== this.recordSeq || this.recording === null) return;
    this.recordingSeconds = seconds;
    if (seconds >= MAX_CLIP_SECONDS) void this.stopRecording();
  }

  // The recorder stopped on its own: kept, with why unless it was the limit.
  private onRecordingStopped(seq: number, reason: RecordingStopReason): void {
    if (seq !== this.recordSeq || this.recording === null) return;
    void this.stopRecording(reason === 'finished' ? null : RECORDING_STOPPED_MESSAGE);
  }

  // Each photo is compressed as it is added; one that fails is left out and
  // the others are kept. A choice in the Add photos sheet closes it before
  // the picker opens.
  private async addPhotos(pick: () => Promise<PickResult>): Promise<void> {
    this.isChoosingPhotoSource = false;
    if (!this.canAddPhotos) return;
    const seq = ++this.pickSeq;
    this.isAddingPhotos = true;
    this.sendError = null;
    try {
      const result = await pick();
      if (seq !== this.pickSeq) return;
      if (result.status === 'denied') {
        runInAction(() => {
          this.sendError = CAMERA_DENIED_MESSAGE;
        });
        return;
      }
      if (result.status === 'cancelled') return;
      for (const uri of result.uris) {
        try {
          const compressed = await compressPhoto(uri);
          if (seq !== this.pickSeq) return;
          runInAction(() => {
            this.draftPhotos.push({ key: String(++this.photoKeySeq), uri: compressed });
          });
        } catch {
          if (seq !== this.pickSeq) return;
          runInAction(() => {
            this.sendError = PHOTO_FAILED_MESSAGE;
          });
        }
      }
    } catch {
      if (seq !== this.pickSeq) return;
      runInAction(() => {
        this.sendError = PHOTO_FAILED_MESSAGE;
      });
    } finally {
      if (seq === this.pickSeq) {
        runInAction(() => {
          this.isAddingPhotos = false;
        });
      }
    }
  }

  // One send at a time. The first turn creates the session, whose response
  // carries no message, so the conversation is then read from the server.
  // The draft is cleared only once the server has the turn.
  async send(): Promise<void> {
    if (!this.canSend) return;
    const { sessionId } = this;
    const turn: CustomerTurn = {
      body: this.draftText.trim() || null,
      photoUris: this.draftPhotos.map((photo) => photo.uri),
      audioUri: this.draftAudio?.uri ?? null,
    };
    const seq = ++this.sendSeq;
    this.isSending = true;
    this.sendError = null;
    if (this.playback.playingKey === DRAFT_CLIP_KEY) this.playback.stop();
    try {
      if (sessionId === null) {
        const { session } = await createIntakeSession(turn);
        if (seq !== this.sendSeq) return;
        runInAction(() => {
          this.sessionId = session.id;
          this.clearDraft();
        });
        setItem(SESSION_KEY, session.id).catch(() => {
          // The conversation goes on in memory; it just won't come back after
          // the app closes (docs/decisions.md "Deliberate catches").
        });
        await this.load();
      } else {
        const { message } = await addIntakeMessage(sessionId, turn);
        if (seq !== this.sendSeq) return;
        runInAction(() => {
          this.messages.push(message);
          // A load that started before this turn would drop it.
          this.loadSeq++;
          this.isLoading = false;
          this.clearDraft();
        });
      }
    } catch (err) {
      if (seq !== this.sendSeq) return;
      runInAction(() => {
        if (hasCode(err, SESSION_ALREADY_BOOKED_CODE)) this.bookedRefused = true;
        this.sendError = sendErrorMessage(err, turn);
      });
    } finally {
      if (seq === this.sendSeq) {
        runInAction(() => {
          this.isSending = false;
        });
      }
    }
  }

  // Refetches the conversation; on focus, and as the retry after a failed
  // load. Never throws: a failure is kept in loadError.
  async load(): Promise<void> {
    const { sessionId } = this;
    if (sessionId === null) return;
    const seq = ++this.loadSeq;
    this.isLoading = true;
    this.loadError = null;
    try {
      const { session } = await getIntakeSession(sessionId);
      if (seq !== this.loadSeq) return;
      if (session.diagnosis !== null && !isWellFormedDiagnosis(session.diagnosis)) {
        throw new Error('GET /intake-sessions/:id returned a malformed diagnosis');
      }
      // The diagnosis arriving while the customer waited on it.
      const arrived =
        this.aiStatus === AI_STATUS.PENDING &&
        session.aiStatus === AI_STATUS.DONE &&
        session.diagnosis !== null;
      if (arrived) confirmHaptic();
      runInAction(() => {
        if (arrived) this.justDiagnosed = true;
        this.messages = session.messages;
        this.aiStatus = session.aiStatus;
        this.diagnosis = session.diagnosis;
        this.requestId = session.requestId;
        this.hasLoaded = true;
      });
    } catch (err) {
      if (seq !== this.loadSeq) return;
      // Gone, or not this customer's (a kept id from someone signed out):
      // nothing to continue, so a fresh conversation starts.
      if (hasCode(err, NOT_FOUND_CODE)) {
        runInAction(() => this.reset());
        return;
      }
      runInAction(() => {
        this.loadError = toUserMessage(err);
      });
    } finally {
      if (seq === this.loadSeq) {
        runInAction(() => {
          this.isLoading = false;
        });
      }
    }
  }

  // Asks for a diagnosis; the 202 means it runs in the background, followed
  // by polling. An analysis already running is followed instead.
  async startAnalysis(): Promise<void> {
    const { sessionId } = this;
    if (sessionId === null || !this.canStartAnalysis) return;
    const seq = ++this.startSeq;
    this.isStarting = true;
    this.analysisError = null;
    this.aiUnavailable = false;
    try {
      const { aiStatus } = await startIntakeAnalysis(sessionId);
      if (seq !== this.startSeq) return;
      runInAction(() => {
        this.aiStatus = aiStatus;
        this.diagnosis = null;
        this.followAnalysis();
      });
      this.schedulePoll();
    } catch (err) {
      if (seq !== this.startSeq) return;
      if (hasCode(err, ANALYSIS_PENDING_CODE)) {
        runInAction(() => this.followAnalysis());
        await this.refreshAnalysis();
        return;
      }
      runInAction(() => {
        if (hasCode(err, SESSION_ALREADY_BOOKED_CODE)) {
          this.bookedRefused = true;
          return;
        }
        if (hasCode(err, ANALYSIS_CAP_REACHED_CODE)) this.capReached = true;
        if (hasCode(err, AI_NOT_CONFIGURED_CODE)) this.aiUnavailable = true;
        this.analysisError = toUserMessage(err);
      });
    } finally {
      if (seq === this.startSeq) {
        runInAction(() => {
          this.isStarting = false;
        });
      }
    }
  }

  // The chat came into focus: read the session once, then poll if an
  // analysis is still running.
  focus(): Promise<void> {
    this.isFocused = true;
    if (this.sessionId === null && !this.hasRestored) return this.restore();
    return this.refreshAnalysis();
  }

  // The conversation kept from an earlier launch, read once. A send or a
  // reset while it is read wins, and the kept id is dropped.
  private async restore(): Promise<void> {
    this.hasRestored = true;
    const seq = this.sendSeq;
    let kept: string | null = null;
    try {
      kept = await getItem(SESSION_KEY);
    } catch {
      // Unreadable storage: a fresh conversation, as on a first launch
      // (docs/decisions.md "Deliberate catches").
      return;
    }
    if (kept === null || seq !== this.sendSeq || this.sessionId !== null) return;
    runInAction(() => {
      this.sessionId = kept;
    });
    await this.refreshAnalysis();
  }

  // Polling stops whenever the chat loses focus. A recording stops and is
  // kept as the draft; one still asking for the microphone is dropped, so it
  // can't start once the chat is gone.
  blur(): void {
    this.isFocused = false;
    this.justDiagnosed = false;
    this.stopPolling();
    this.playback.reset();
    if (this.recording !== null) void this.stopRecording(RECORDING_STOPPED_MESSAGE);
    else if (this.isStartingRecording) this.cancelRecording();
  }

  // After a booking: the session is frozen, so the next problem starts a new one.
  startNew(): void {
    this.reset();
  }

  // On sign-out, through startNew, and for a session the server doesn't have.
  reset(): void {
    removeItem(SESSION_KEY).catch(() => {
      // A kept id left behind is refused as NOT_FOUND for anyone else and
      // dropped then (docs/decisions.md "Deliberate catches").
    });
    this.stopPolling();
    this.playback.reset();
    this.cancelRecording();
    this.loadSeq++;
    this.sendSeq++;
    this.pickSeq++;
    this.startSeq++;
    this.sessionId = null;
    this.messages = [];
    this.hasLoaded = false;
    this.isLoading = false;
    this.loadError = null;
    this.isAddingPhotos = false;
    this.isChoosingPhotoSource = false;
    this.isSending = false;
    this.aiStatus = AI_STATUS.NONE;
    this.diagnosis = null;
    this.justDiagnosed = false;
    this.requestId = null;
    this.bookedRefused = false;
    this.isStarting = false;
    this.analysisError = null;
    this.capReached = false;
    this.analysisTimedOut = false;
    this.analysisIsSlow = false;
    this.analysisStartedAt = null;
    this.aiUnavailable = false;
    this.isChoosingTrade = false;
    this.clearDraft();
  }

  // Starts the 60 s deadline for the analysis now running.
  private followAnalysis(): void {
    this.analysisStartedAt = Date.now();
    this.analysisTimedOut = false;
    this.analysisIsSlow = false;
  }

  // One GET; then, while the analysis is pending, another in 2 s, until the
  // deadline turns it into the failed state.
  private async refreshAnalysis(): Promise<void> {
    this.stopPolling();
    await this.load();
    if (this.aiStatus !== AI_STATUS.PENDING) return;
    const startedAt = this.analysisStartedAt ?? Date.now();
    const elapsed = Date.now() - startedAt;
    if (elapsed >= ANALYSIS_DEADLINE_MS) {
      runInAction(() => {
        this.analysisTimedOut = true;
      });
      return;
    }
    if (elapsed >= SLOW_ANALYSIS_MS && !this.analysisIsSlow) {
      runInAction(() => {
        this.analysisIsSlow = true;
      });
    }
    this.analysisStartedAt = startedAt;
    this.schedulePoll();
  }

  private schedulePoll(): void {
    this.stopPolling();
    if (!this.isFocused) return;
    this.pollTimer = setTimeout(() => {
      this.pollTimer = null;
      void this.refreshAnalysis();
    }, POLL_INTERVAL_MS);
  }

  private stopPolling(): void {
    if (this.pollTimer !== null) clearTimeout(this.pollTimer);
    this.pollTimer = null;
  }

  private clearDraft(): void {
    this.draftText = '';
    this.draftPhotos = [];
    this.draftAudio = null;
    this.recordingNotice = null;
    this.micBlocked = false;
    this.sendError = null;
  }
}

export const intakeStore = new IntakeStore();
authStore.onSignOut(() => intakeStore.reset());
