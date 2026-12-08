import { makeAutoObservable, runInAction } from 'mobx';

import type { IntakeDiagnosis, IntakeMessage, IntakePhoto } from '@/api/intake';
import { shareText } from '@/lib/diagnosisText';
import { AI_STATUS, MESSAGE_SENDER, type AiStatus } from '@/lib/enums';
import { shareImageOrText, type ShareTarget } from '@/lib/share';
import { authStore } from '@/stores/auth/AuthStore';
import { intakeStore } from '@/stores/intake/IntakeStore';

export const SHARE_FAILED_MESSAGE = "We couldn't share the diagnosis. Try again.";
export const PHOTO_FAILED_MESSAGE =
  "Your photo couldn't load. The diagnosis can still be shared without it.";

// What the share sheet reads from the intake conversation.
export interface DiagnosisSource {
  readonly sessionId: string | null;
  readonly aiStatus: AiStatus;
  readonly diagnosis: IntakeDiagnosis | null;
  readonly messages: readonly IntakeMessage[];
}

// The sheet that shares the intake's diagnosis as an image. It is open only
// for the session it was opened on, so a new session or a sign-out (which
// clears the session) closes it. User-scoped, so it is cleared on sign-out.
export class DiagnosisShareStore {
  // Off on every open: the photo shows the inside of the customer's home.
  includePhoto = false;
  // The preview's photo has loaded, so a capture includes it.
  isPhotoLoaded = false;
  isSharing = false;
  error: string | null = null;
  // The photo couldn't load (offline, an expired token, the server down), so
  // it was turned off rather than leaving Share off for good.
  photoError: string | null = null;
  private openedFor: string | null = null;
  // Bumped by open, close and reset, so a share in flight lands nowhere.
  private shareSeq = 0;

  constructor(private readonly intake: DiagnosisSource) {
    makeAutoObservable<this, 'intake' | 'shareSeq'>(this, { intake: false, shareSeq: false });
  }

  get canShare(): boolean {
    return this.intake.aiStatus === AI_STATUS.DONE && this.intake.diagnosis !== null;
  }

  get isOpen(): boolean {
    return this.openedFor !== null && this.openedFor === this.intake.sessionId && this.canShare;
  }

  // The customer's first photo in the session; with none, there is no toggle.
  get photo(): IntakePhoto | null {
    for (const message of this.intake.messages) {
      if (message.sender === MESSAGE_SENDER.CUSTOMER && message.photos.length > 0) {
        return message.photos[0];
      }
    }
    return null;
  }

  // A photo that is on must have loaded, or the image would go without it.
  get canSubmit(): boolean {
    return this.isOpen && !this.isSharing && (!this.includePhoto || this.isPhotoLoaded);
  }

  // TalkBack reads the preview as one item, in the words that are sent.
  get previewLabel(): string | null {
    const { diagnosis } = this.intake;
    return diagnosis === null ? null : `Share preview: ${shareText(diagnosis)}`;
  }

  open(): void {
    if (this.intake.sessionId === null || !this.canShare) return;
    this.shareSeq++;
    this.openedFor = this.intake.sessionId;
    this.includePhoto = false;
    this.isPhotoLoaded = false;
    this.isSharing = false;
    this.error = null;
    this.photoError = null;
  }

  close(): void {
    this.shareSeq++;
    this.openedFor = null;
    this.isSharing = false;
    this.error = null;
  }

  togglePhoto(): void {
    if (this.isSharing || this.photo === null) return;
    this.includePhoto = !this.includePhoto;
    this.isPhotoLoaded = false;
    this.photoError = null;
  }

  photoLoaded(): void {
    this.isPhotoLoaded = true;
  }

  // An error from a photo already turned off (a late load) changes nothing.
  photoFailed(): void {
    if (!this.includePhoto) return;
    this.includePhoto = false;
    this.isPhotoLoaded = false;
    this.photoError = PHOTO_FAILED_MESSAGE;
  }

  // Shares the preview as an image, or as text when it can't be captured.
  // A dismissed share sheet is not an error. Never throws: a failure is kept
  // in error.
  async share(target: ShareTarget): Promise<void> {
    const { diagnosis } = this.intake;
    if (!this.canSubmit || diagnosis === null) return;
    const seq = ++this.shareSeq;
    this.isSharing = true;
    this.error = null;
    try {
      await shareImageOrText(target, shareText(diagnosis));
    } catch {
      if (seq !== this.shareSeq) return;
      runInAction(() => {
        this.error = SHARE_FAILED_MESSAGE;
      });
    } finally {
      if (seq === this.shareSeq) {
        runInAction(() => {
          this.isSharing = false;
        });
      }
    }
  }

  reset(): void {
    this.close();
    this.includePhoto = false;
    this.isPhotoLoaded = false;
    this.photoError = null;
  }
}

export const diagnosisShareStore = new DiagnosisShareStore(intakeStore);
authStore.onSignOut(() => diagnosisShareStore.reset());
