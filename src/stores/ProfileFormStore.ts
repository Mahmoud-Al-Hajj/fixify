import { makeAutoObservable, runInAction } from 'mobx';

import { updateCurrentUser, type UpdateCurrentUserBody } from '@/api/users';
import { toUserMessage } from '@/lib/apiClient';
import { fullNameProblem, phoneProblem } from '@/lib/validation';
import { authStore } from '@/stores/AuthStore';

// The signed-in user's name and phone, for both roles, saved with PATCH
// /users/me. Opened from AuthStore's user, which changes only from the
// server's answer. Problems show from the first Save. User-scoped, so it is
// cleared on sign-out.
export class ProfileFormStore {
  fullName = '';
  phone = '';
  showErrors = false;
  isSubmitting = false;
  error: string | null = null;
  // Only the newest submit may write its result.
  private submitSeq = 0;

  constructor() {
    makeAutoObservable<this, 'submitSeq'>(this, { submitSeq: false });
  }

  get fullNameError(): string | undefined {
    return this.showErrors ? fullNameProblem(this.fullName) : undefined;
  }

  get phoneError(): string | undefined {
    return this.showErrors ? phoneProblem(this.phone) : undefined;
  }

  // Only what differs from the stored user, as the server asks.
  private get changes(): UpdateCurrentUserBody {
    const fullName = this.fullName.trim();
    const phone = this.phone.trim();
    return {
      ...(fullName !== authStore.user?.fullName && { fullName }),
      ...(phone !== authStore.user?.phone && { phone }),
    };
  }

  open(): void {
    this.fullName = authStore.user?.fullName ?? '';
    this.phone = authStore.user?.phone ?? '';
    this.showErrors = false;
    this.error = null;
  }

  setFullName(value: string): void {
    this.fullName = value;
  }

  setPhone(value: string): void {
    this.phone = value;
  }

  // Sent once, never retried; true once the server stored it, or when nothing
  // changed and there was nothing to send.
  async submit(): Promise<boolean> {
    if (this.isSubmitting) return false;
    this.showErrors = true;
    this.error = null;
    if (fullNameProblem(this.fullName) || phoneProblem(this.phone)) return false;
    const body = this.changes;
    if (Object.keys(body).length === 0) return true;
    const seq = ++this.submitSeq;
    this.isSubmitting = true;
    try {
      const { user } = await updateCurrentUser(body);
      if (seq !== this.submitSeq) return false;
      authStore.setUser(user);
      return true;
    } catch (err) {
      if (seq !== this.submitSeq) return false;
      runInAction(() => {
        this.error = toUserMessage(err);
      });
      return false;
    } finally {
      if (seq === this.submitSeq) {
        runInAction(() => {
          this.isSubmitting = false;
        });
      }
    }
  }

  reset(): void {
    this.submitSeq++;
    this.fullName = '';
    this.phone = '';
    this.showErrors = false;
    this.isSubmitting = false;
    this.error = null;
  }
}

export const profileFormStore = new ProfileFormStore();
authStore.onSignOut(() => profileFormStore.reset());
