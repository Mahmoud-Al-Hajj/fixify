import { makeAutoObservable, runInAction } from 'mobx';

import { replaceOwnAvailability } from '@/api/providers';
import { toUserMessage } from '@/lib/apiClient';
import { HALF_HOURS, isOneWindowEveryDay } from '@/lib/workingHours';
import { authStore } from '@/stores/AuthStore';
import { availabilityStore } from '@/stores/AvailabilityStore';

const DEFAULT_START = '09:00';
const DEFAULT_END = '17:00';

// The working-hours form: the days the provider works and one window for all
// of them, sent as the whole week with PUT /providers/me/availability. Opened
// from the hours AvailabilityStore last read; what shows after a save is what
// the server stored. User-scoped, so it is cleared on sign-out.
export class WorkingHoursFormStore {
  days: number[] = [];
  startTime = DEFAULT_START;
  endTime = DEFAULT_END;
  isSubmitting = false;
  error: string | null = null;
  // Only the newest submit may write its result.
  private submitSeq = 0;

  constructor() {
    makeAutoObservable<this, 'submitSeq'>(this, { submitSeq: false });
  }

  // A start needs a later end, so the last time isn't offered.
  get startOptions(): readonly string[] {
    return HALF_HOURS.slice(0, -1);
  }

  get endOptions(): readonly string[] {
    return HALF_HOURS.filter((time) => time > this.startTime);
  }

  // The stored hours differ by day, or a day has two windows; saving replaces
  // them with one window for every chosen day.
  get hadMixedHours(): boolean {
    const hours = availabilityStore.workingHours ?? [];
    return hours.length > 0 && !isOneWindowEveryDay(hours);
  }

  open(): void {
    const hours = availabilityStore.workingHours ?? [];
    this.days = [...new Set(hours.map((h) => h.weekday))];
    this.startTime = hours[0]?.startTime ?? DEFAULT_START;
    this.endTime = hours[0]?.endTime ?? DEFAULT_END;
    this.error = null;
  }

  isWorkDay(weekday: number): boolean {
    return this.days.includes(weekday);
  }

  toggleDay(weekday: number): void {
    this.days = this.isWorkDay(weekday)
      ? this.days.filter((d) => d !== weekday)
      : [...this.days, weekday];
  }

  // An end that no longer comes after the start moves to the first time that does.
  setStart(time: string): void {
    this.startTime = time;
    if (this.endTime <= time) this.endTime = this.endOptions[0];
  }

  setEnd(time: string): void {
    this.endTime = time;
  }

  // Sent once, never retried; true once the server stored the hours.
  async submit(): Promise<boolean> {
    if (this.isSubmitting) return false;
    const seq = ++this.submitSeq;
    this.isSubmitting = true;
    this.error = null;
    const availability = [...this.days]
      .sort((a, b) => a - b)
      .map((weekday) => ({ weekday, startTime: this.startTime, endTime: this.endTime }));
    try {
      const response = await replaceOwnAvailability({ availability });
      if (seq !== this.submitSeq) return false;
      availabilityStore.setWorkingHours(response.availability);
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
    this.days = [];
    this.startTime = DEFAULT_START;
    this.endTime = DEFAULT_END;
    this.isSubmitting = false;
    this.error = null;
  }
}

export const workingHoursFormStore = new WorkingHoursFormStore();
authStore.onSignOut(() => workingHoursFormStore.reset());
