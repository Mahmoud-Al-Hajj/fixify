import { makeAutoObservable, runInAction } from 'mobx';

import {
  getProvider,
  updateOwnProvider,
  type OfferedCategory,
  type ProviderDetails,
  type WeeklyHours,
} from '@/api/providers';
import { LeavingSubmit } from '@/helpers/LeavingSubmit';
import { PullState } from '@/helpers/PullState';
import { toUserMessage } from '@/lib/apiClient';
import { authStore } from '@/stores/auth/AuthStore';

export type BookingBlock = 'paused' | 'setup';

// Whether the signed-in provider takes new jobs, and their weekly working
// hours. Read from their own profile (GET /providers/:id; a provider's id is
// their user id) on every visit to the provider home, and changed with PATCH
// /providers/me. Never optimistic: the switch shows what the server answered.
// Paused, customers can't see the provider's times or book them; jobs already
// booked go on. The hours are changed by WorkingHoursFormStore. The whole
// profile is kept too, for the provider's own profile screen. User-scoped, so
// it is cleared on sign-out.
export class AvailabilityStore {
  // The provider's own profile as last answered; null until the first load.
  // Its availability is not read: workingHours is the current copy.
  profile: ProviderDetails | null = null;
  isAccepting: boolean | null = null;
  // Null until the first load answers.
  workingHours: WeeklyHours[] | null = null;
  isLoading = false;
  readonly pull = new PullState();
  error: string | null = null;
  isSaving = false;
  saveError: string | null = null;
  readonly areaSaving = new LeavingSubmit();
  areaError: string | null = null;
  // Only the newest load or save may write its result.
  private loadSeq = 0;
  private saveSeq = 0;
  private areaSaveSeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq' | 'saveSeq' | 'areaSaveSeq'>(this, {
      loadSeq: false,
      saveSeq: false,
      areaSaveSeq: false,
    });
  }

  get isSavingArea(): boolean {
    return this.areaSaving.isSubmitting;
  }

  // Loaded, and no working hours: customers have no times to book.
  get hoursMissing(): boolean {
    return this.workingHours !== null && this.workingHours.length === 0;
  }

  // Why customers can't book this provider, for the empty jobs copy: paused,
  // or a setup step (district, hours) missing. Null once bookable, and until
  // the first load answers.
  get bookingBlock(): BookingBlock | null {
    if (this.profile === null || this.isAccepting === null) return null;
    if (!this.isAccepting) return 'paused';
    if (this.profile.area === null || this.hoursMissing) return 'setup';
    return null;
  }

  async load(): Promise<void> {
    const id = authStore.user?.id;
    if (id === undefined) return;
    const seq = ++this.loadSeq;
    this.isLoading = true;
    this.error = null;
    try {
      const { provider } = await getProvider(id);
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        this.profile = provider;
        this.isAccepting = provider.isAccepting;
        this.workingHours = provider.availability;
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

  // Sent once, never retried; a tap while saving sends nothing.
  async setAccepting(next: boolean): Promise<void> {
    if (this.isSaving) return;
    const seq = ++this.saveSeq;
    this.isSaving = true;
    this.saveError = null;
    try {
      const { provider } = await updateOwnProvider({ isAccepting: next });
      if (seq !== this.saveSeq) return;
      runInAction(() => {
        this.profile = provider;
        this.isAccepting = provider.isAccepting;
        this.workingHours = provider.availability;
      });
    } catch (err) {
      if (seq !== this.saveSeq) return;
      runInAction(() => {
        this.saveError = toUserMessage(err);
      });
    } finally {
      if (seq === this.saveSeq) {
        runInAction(() => {
          this.isSaving = false;
        });
      }
    }
  }

  // Sent once, never retried; a tap while saving sends nothing. True only when
  // the server stored it; then it stays saving while the list screen leaves
  // (LeavingSubmit), and openArea() clears it. A load already in flight was
  // sent before the save, so its answer is dropped.
  async setArea(district: string): Promise<boolean> {
    if (this.isSavingArea) return false;
    const seq = ++this.areaSaveSeq;
    this.areaSaving.begin();
    this.areaError = null;
    try {
      const { provider } = await updateOwnProvider({ area: district });
      this.areaSaving.succeeded();
      if (seq !== this.areaSaveSeq) return false;
      runInAction(() => {
        this.loadSeq++;
        this.isLoading = false;
        this.profile = provider;
        this.isAccepting = provider.isAccepting;
        this.workingHours = provider.availability;
      });
      return true;
    } catch (err) {
      runInAction(() => {
        this.areaSaving.failed();
        if (seq === this.areaSaveSeq) this.areaError = toUserMessage(err);
      });
      return false;
    }
  }

  // On every visit to the district list.
  openArea(): void {
    this.areaSaving.open();
    this.areaError = null;
  }

  // The hours the server stored after a save. A load already in flight was
  // sent before the save, so its answer is dropped.
  setWorkingHours(hours: WeeklyHours[]): void {
    this.loadSeq++;
    this.isLoading = false;
    this.workingHours = hours;
  }

  // The profile the server answered after a save elsewhere (the bio). A load
  // already in flight was sent before the save, so its answer is dropped.
  setProfile(provider: ProviderDetails): void {
    this.loadSeq++;
    this.isLoading = false;
    this.profile = provider;
    this.isAccepting = provider.isAccepting;
    this.workingHours = provider.availability;
  }

  // The trades the server stored after a save. A load already in flight was
  // sent before the save, so its answer is dropped.
  setCategories(categories: OfferedCategory[]): void {
    this.loadSeq++;
    this.isLoading = false;
    if (this.profile !== null) this.profile = { ...this.profile, categories };
  }

  reset(): void {
    this.loadSeq++;
    this.saveSeq++;
    this.areaSaveSeq++;
    this.profile = null;
    this.isAccepting = null;
    this.workingHours = null;
    this.isLoading = false;
    this.error = null;
    this.isSaving = false;
    this.saveError = null;
    this.areaSaving.reset();
    this.areaError = null;
  }
}

export const availabilityStore = new AvailabilityStore();
authStore.onSignOut(() => availabilityStore.reset());
