import { makeAutoObservable, runInAction } from 'mobx';

import {
  addIntakeMessage,
  createIntakeSession,
  getIntakeSession,
  intakePhotoSource,
  type IntakeMessage,
} from '@/api/intake';
import { toUserMessage } from '@/lib/apiClient';
import { compressPhoto, pickFromLibrary, takeWithCamera, type PickResult } from '@/lib/photos';
import { authStore } from '@/stores/AuthStore';

// Limits mirror fixify-server: the text is trimmed and at most 2000
// characters (src/routes/intake.schema.ts:5), at most 5 photos per message
// (src/middlewares/upload.ts:6) and 20 per session (src/libraries/intake.ts:34).
const MAX_TEXT_LENGTH = 2000;
const MAX_PHOTOS_PER_MESSAGE = 5;
const MAX_PHOTOS_PER_SESSION = 20;

const CAMERA_DENIED_MESSAGE = 'Allow camera access in Settings to take a photo.';
const PHOTO_FAILED_MESSAGE = "We couldn't add a photo. Try again.";

// A compressed photo waiting in the composer; key identifies it for removal.
export interface DraftPhoto {
  key: string;
  uri: string;
}

// The customer's intake conversation: the session, its messages as the server
// returned them, and the turn being composed. The session lives in memory
// until sign-out (the server has no way to list a customer's sessions).
// User-scoped, so it is cleared on sign-out.
export class IntakeStore {
  sessionId: string | null = null;
  messages: IntakeMessage[] = [];
  // Whether messages reflect the server since the session was created.
  hasLoaded = false;
  isLoading = false;
  loadError: string | null = null;
  draftText = '';
  draftPhotos: DraftPhoto[] = [];
  isAddingPhotos = false;
  isSending = false;
  // A failed send or photo; the draft is kept.
  sendError: string | null = null;
  // Each bumped by reset, so nothing in flight lands afterwards.
  private loadSeq = 0;
  private sendSeq = 0;
  private pickSeq = 0;
  private photoKeySeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq' | 'sendSeq' | 'pickSeq' | 'photoKeySeq'>(this, {
      loadSeq: false,
      sendSeq: false,
      pickSeq: false,
      photoKeySeq: false,
      photoSource: false,
    });
  }

  // A sent photo's image source, built on each render so the token is never
  // kept here.
  photoSource(url: string): { uri: string; headers: Record<string, string> } {
    return intakePhotoSource(url);
  }

  // Before the first send, or once the conversation has loaded. Until then
  // the session's photo count isn't known and a new turn would be appended to
  // a list that isn't there.
  get isReady(): boolean {
    return this.sessionId === null || this.hasLoaded;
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

  get textError(): string | undefined {
    return this.draftText.trim().length > MAX_TEXT_LENGTH
      ? `Message must be ${MAX_TEXT_LENGTH} characters or fewer`
      : undefined;
  }

  get canSend(): boolean {
    const hasContent = this.draftText.trim() !== '' || this.draftPhotos.length > 0;
    return (
      this.isReady &&
      hasContent &&
      this.textError === undefined &&
      !this.isSending &&
      !this.isAddingPhotos
    );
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

  addFromLibrary(): Promise<void> {
    return this.addPhotos(() => pickFromLibrary(this.photosLeft));
  }

  addFromCamera(): Promise<void> {
    return this.addPhotos(takeWithCamera);
  }

  // Each photo is compressed as it is added; one that fails is left out and
  // the others are kept.
  private async addPhotos(pick: () => Promise<PickResult>): Promise<void> {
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
    const turn = {
      body: this.draftText.trim() || null,
      photoUris: this.draftPhotos.map((photo) => photo.uri),
    };
    const seq = ++this.sendSeq;
    this.isSending = true;
    this.sendError = null;
    try {
      if (sessionId === null) {
        const { session } = await createIntakeSession(turn);
        if (seq !== this.sendSeq) return;
        runInAction(() => {
          this.sessionId = session.id;
          this.clearDraft();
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
        this.sendError = toUserMessage(err);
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
      runInAction(() => {
        this.messages = session.messages;
        this.hasLoaded = true;
      });
    } catch (err) {
      if (seq !== this.loadSeq) return;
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

  // On sign-out.
  reset(): void {
    this.loadSeq++;
    this.sendSeq++;
    this.pickSeq++;
    this.sessionId = null;
    this.messages = [];
    this.hasLoaded = false;
    this.isLoading = false;
    this.loadError = null;
    this.isAddingPhotos = false;
    this.isSending = false;
    this.clearDraft();
  }

  private clearDraft(): void {
    this.draftText = '';
    this.draftPhotos = [];
    this.sendError = null;
  }
}

export const intakeStore = new IntakeStore();
authStore.onSignOut(() => intakeStore.reset());
