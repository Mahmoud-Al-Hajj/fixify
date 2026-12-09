import { makeAutoObservable, runInAction } from 'mobx';

import { updateOwnProvider } from '@/api/providers';
import { LeavingSubmit } from '@/helpers/LeavingSubmit';
import { toUserMessage } from '@/lib/apiClient';
import { authStore } from '@/stores/auth/AuthStore';
import { availabilityStore } from '@/stores/provider-profile/AvailabilityStore';

// The server's limit on a bio, after trimming (updateOwnProviderSchema).
export const BIO_MAX_LENGTH = 1000;

// The signed-in provider's "About" text, saved with PATCH /providers/me.
// Opened from the profile AvailabilityStore holds, which changes only from the
// server's answer. Saved empty, it clears the bio (null). User-scoped, so it is
// cleared on sign-out.
export class AboutFormStore {
  bio = '';
  showErrors = false;
  readonly saving = new LeavingSubmit();
  error: string | null = null;
  // Only the newest submit may write its result.
  private submitSeq = 0;

  constructor() {
    makeAutoObservable<this, 'submitSeq'>(this, { submitSeq: false });
  }

  get isSubmitting(): boolean {
    return this.saving.isSubmitting;
  }

  get bioError(): string | undefined {
    if (!this.showErrors) return undefined;
    return this.bio.trim().length > BIO_MAX_LENGTH
      ? `Keep it to ${BIO_MAX_LENGTH} characters or fewer`
      : undefined;
  }

  // Characters used, for the counter under the box.
  get lengthLabel(): string {
    return `${this.bio.length} / ${BIO_MAX_LENGTH}`;
  }

  open(): void {
    this.bio = availabilityStore.profile?.bio ?? '';
    this.showErrors = false;
    this.saving.open();
    this.error = null;
  }

  setBio(value: string): void {
    this.bio = value;
  }

  // Sent once, never retried; true once the server stored it, or when nothing
  // changed. A stored save stays submitting (LeavingSubmit).
  async submit(): Promise<boolean> {
    if (this.isSubmitting) return false;
    this.showErrors = true;
    this.error = null;
    const trimmed = this.bio.trim();
    if (trimmed.length > BIO_MAX_LENGTH) return false;
    const bio = trimmed === '' ? null : trimmed;
    if (bio === (availabilityStore.profile?.bio ?? null)) return true;
    const seq = ++this.submitSeq;
    this.saving.begin();
    try {
      const { provider } = await updateOwnProvider({ bio });
      this.saving.succeeded();
      if (seq !== this.submitSeq) return false;
      availabilityStore.setProfile(provider);
      return true;
    } catch (err) {
      runInAction(() => {
        this.saving.failed();
        if (seq === this.submitSeq) this.error = toUserMessage(err);
      });
      return false;
    }
  }

  reset(): void {
    this.submitSeq++;
    this.saving.reset();
    this.bio = '';
    this.showErrors = false;
    this.error = null;
  }
}

export const aboutFormStore = new AboutFormStore();
authStore.onSignOut(() => aboutFormStore.reset());
