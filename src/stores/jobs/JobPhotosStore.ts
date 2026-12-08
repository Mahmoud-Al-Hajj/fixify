import { makeAutoObservable, runInAction } from 'mobx';

import {
  addRequestPhotos,
  listRequestPhotos,
  requestPhotoSource,
  type RequestPhoto,
} from '@/api/requests';
import { toUserMessage } from '@/lib/apiClient';
import { isWallClock } from '@/lib/dateTime';
import { isEnumValue, PHOTO_KIND, type PhotoKind } from '@/lib/enums';
import { compressPhoto, pickFromLibrary, takeWithCamera, type PickResult } from '@/lib/photos';
import { authStore } from '@/stores/auth/AuthStore';

// fixify-server src/libraries/request-photos.ts MAX_PHOTOS_PER_REQUEST and
// src/middlewares/upload.ts MAX_PHOTOS.
export const MAX_JOB_PHOTOS = 30;
export const MAX_PHOTOS_PER_UPLOAD = 5;

export const CAMERA_DENIED_MESSAGE = 'Allow camera access in Settings to take a photo.';
export const PHOTO_FAILED_MESSAGE = "A photo couldn't be prepared. Try again.";

function isWellFormedPhoto(photo: RequestPhoto): boolean {
  return isEnumValue(PHOTO_KIND, photo.kind) && isWallClock(photo.createdAt);
}

// One job's photos from its provider, for either side: before, after and
// extra. The provider adds them a batch at a time: pick, compress on the
// phone, then one upload with one sending state, no per-photo progress
// (CLAUDE.md "Photos"). What shows is what the server returned. Fetched on
// every visit to the job. User-scoped, so it is cleared on sign-out.
export class JobPhotosStore {
  jobId: string | null = null;
  photos: RequestPhoto[] = [];
  isLoading = false;
  error: string | null = null;
  // The batch being picked, compressed and sent, if any.
  sendingKind: PhotoKind | null = null;
  sendError: string | null = null;
  // The batch whose source, camera or library, is being chosen in a sheet.
  sourceKind: PhotoKind | null = null;
  // Only the newest load or send may write its result.
  private loadSeq = 0;
  private sendSeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq' | 'sendSeq'>(this, {
      loadSeq: false,
      sendSeq: false,
      photoSource: false,
    });
  }

  // An image source for a photo, built on each render so the token is never
  // kept here.
  photoSource(url: string): { uri: string; headers: Record<string, string> } {
    return requestPhotoSource(url);
  }

  get photosByKind(): Record<PhotoKind, RequestPhoto[]> {
    const groups: Record<PhotoKind, RequestPhoto[]> = {
      [PHOTO_KIND.BEFORE]: [],
      [PHOTO_KIND.AFTER]: [],
      [PHOTO_KIND.EXTRA]: [],
    };
    for (const photo of this.photos) groups[photo.kind].push(photo);
    return groups;
  }

  // The pair shown side by side: the first before photo, the job as found,
  // and the newest after photo, the job as left. Null until both exist.
  get comparePair(): { before: RequestPhoto; after: RequestPhoto } | null {
    const { before, after } = this.photosByKind;
    if (before.length === 0 || after.length === 0) return null;
    return { before: before[0], after: after[after.length - 1] };
  }

  // How many photos the next batch may hold.
  get batchLimit(): number {
    return Math.max(0, Math.min(MAX_PHOTOS_PER_UPLOAD, MAX_JOB_PHOTOS - this.photos.length));
  }

  // The job holds MAX_JOB_PHOTOS, so no batch can start.
  get isFull(): boolean {
    return this.batchLimit === 0;
  }

  // A new batch can start: none is being sent and the job has room.
  get canAdd(): boolean {
    return this.sendingKind === null && this.batchLimit > 0;
  }

  // Runs on every focus. Another job starts from nothing.
  open(jobId: string): Promise<void> {
    if (jobId !== this.jobId) {
      this.clear();
      this.jobId = jobId;
    }
    this.sendError = null;
    return this.load();
  }

  async load(): Promise<void> {
    const id = this.jobId;
    if (id === null) return;
    const seq = ++this.loadSeq;
    this.isLoading = true;
    this.error = null;
    try {
      const { photos } = await listRequestPhotos(id);
      if (seq !== this.loadSeq) return;
      if (!photos.every(isWellFormedPhoto)) {
        throw new Error('GET /requests/:id/photos returned an unknown kind or a malformed time');
      }
      runInAction(() => {
        this.photos = photos;
      });
    } catch (err) {
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        this.error = toUserMessage(err);
      });
    } finally {
      if (seq === this.loadSeq) {
        runInAction(() => {
          this.isLoading = false;
        });
      }
    }
  }

  // Asks where a new batch comes from; nothing to ask while one can't start.
  chooseSource(kind: PhotoKind): void {
    if (!this.canAdd) return;
    this.sourceKind = kind;
  }

  closeSource(): void {
    this.sourceKind = null;
  }

  addFromLibrary(kind: PhotoKind): Promise<void> {
    this.sourceKind = null;
    return this.send(kind, () => pickFromLibrary(this.batchLimit));
  }

  addFromCamera(kind: PhotoKind): Promise<void> {
    this.sourceKind = null;
    return this.send(kind, takeWithCamera);
  }

  reset(): void {
    this.loadSeq++;
    this.sendSeq++;
    this.jobId = null;
    this.clear();
  }

  private clear(): void {
    this.photos = [];
    this.isLoading = false;
    this.error = null;
    this.sendingKind = null;
    this.sendError = null;
    this.sourceKind = null;
  }

  // Sent once, never retried. A photo that can't be compressed stops the
  // batch, so nothing is sent short without the provider knowing.
  private async send(kind: PhotoKind, pick: () => Promise<PickResult>): Promise<void> {
    const id = this.jobId;
    if (id === null || !this.canAdd) return;
    const seq = ++this.sendSeq;
    this.sendingKind = kind;
    this.sendError = null;
    try {
      const result = await pick();
      if (seq !== this.sendSeq) return;
      if (result.status === 'denied') {
        runInAction(() => {
          this.sendError = CAMERA_DENIED_MESSAGE;
        });
        return;
      }
      if (result.status === 'cancelled') return;
      let uris: string[];
      try {
        uris = await Promise.all(result.uris.map((uri) => compressPhoto(uri)));
      } catch {
        if (seq !== this.sendSeq) return;
        runInAction(() => {
          this.sendError = PHOTO_FAILED_MESSAGE;
        });
        return;
      }
      if (seq !== this.sendSeq) return;
      const { photos } = await addRequestPhotos(id, kind, uris);
      if (seq !== this.sendSeq) return;
      runInAction(() => {
        this.photos = [...this.photos, ...photos];
      });
    } catch (err) {
      if (seq !== this.sendSeq) return;
      runInAction(() => {
        this.sendError = toUserMessage(err);
      });
    } finally {
      if (seq === this.sendSeq) {
        runInAction(() => {
          this.sendingKind = null;
        });
      }
    }
  }
}

export const jobPhotosStore = new JobPhotosStore();
authStore.onSignOut(() => jobPhotosStore.reset());
