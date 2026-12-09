import { makeAutoObservable, runInAction } from 'mobx';

import { replaceOwnAvailability, type WeeklyHours } from '@/api/providers';
import { LeavingSubmit } from '@/helpers/LeavingSubmit';
import { toUserMessage } from '@/lib/apiClient';
import { HALF_HOURS, isOneWindowEveryDay, WEEKDAYS } from '@/lib/workingHours';
import { authStore } from '@/stores/auth/AuthStore';
import { availabilityStore } from '@/stores/provider-profile/AvailabilityStore';

const DEFAULT_START = '09:00';
const DEFAULT_END = '17:00';

type DayWindow = Omit<WeeklyHours, 'weekday'>;

export type HoursField = 'start' | 'end';

// Every day closed, keyed by weekday (0 is Sunday).
function closedWeek(): Record<number, DayWindow | null> {
  return Object.fromEntries(WEEKDAYS.map(({ weekday }) => [weekday, null]));
}

// The working-hours form, sent as the whole week with PUT
// /providers/me/availability. Two drafts: the days the provider works with one
// window for all of them, or a window (or closed) per day; submit sends the
// one sameEveryDay picks. One window a day: a stored day with several opens
// with its first. Opened from the hours AvailabilityStore last read; what
// shows after a save is what the server stored. User-scoped, so it is cleared
// on sign-out.
export class WorkingHoursFormStore {
  sameEveryDay = true;
  days: number[] = [];
  startTime = DEFAULT_START;
  endTime = DEFAULT_END;
  perDay: Record<number, DayWindow | null> = closedWeek();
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

  // A start needs a later end, so the last time isn't offered.
  get startOptions(): readonly string[] {
    return HALF_HOURS.slice(0, -1);
  }

  get endOptions(): readonly string[] {
    return HALF_HOURS.filter((time) => time > this.startTime);
  }

  // Saving in the current mode can't keep the stored hours as they are: one
  // window for every day can't hold hours that differ by day, and neither mode
  // holds a day with two windows.
  get losesStoredHours(): boolean {
    const hours = availabilityStore.workingHours ?? [];
    if (this.sameEveryDay) return hours.length > 0 && !isOneWindowEveryDay(hours);
    return new Set(hours.map((h) => h.weekday)).size < hours.length;
  }

  // Opens per day when the stored hours aren't one window every day.
  open(): void {
    const hours = availabilityStore.workingHours ?? [];
    this.sameEveryDay = hours.length === 0 || isOneWindowEveryDay(hours);
    this.days = [...new Set(hours.map((h) => h.weekday))];
    this.startTime = hours[0]?.startTime ?? DEFAULT_START;
    this.endTime = hours[0]?.endTime ?? DEFAULT_END;
    const perDay = closedWeek();
    for (const { weekday, startTime, endTime } of hours) {
      perDay[weekday] ??= { startTime, endTime };
    }
    this.perDay = perDay;
    this.saving.open();
    this.error = null;
  }

  // Off: each chosen day takes the shared window and the rest are closed. On:
  // the open days with the window of the first from Monday, so different
  // hours by day become one.
  setSameEveryDay(on: boolean): void {
    if (on === this.sameEveryDay) return;
    this.sameEveryDay = on;
    if (on) {
      const open = WEEKDAYS.filter(({ weekday }) => this.perDay[weekday] !== null);
      this.days = open.map(({ weekday }) => weekday);
      const first = open.length > 0 ? this.perDay[open[0].weekday] : null;
      if (first) {
        this.startTime = first.startTime;
        this.endTime = first.endTime;
      }
      return;
    }
    const perDay = closedWeek();
    for (const weekday of this.days) {
      perDay[weekday] = { startTime: this.startTime, endTime: this.endTime };
    }
    this.perDay = perDay;
  }

  setDayOpen(weekday: number, open: boolean): void {
    this.perDay[weekday] = open ? { startTime: DEFAULT_START, endTime: DEFAULT_END } : null;
  }

  // A closed day offers nothing.
  endOptionsFor(weekday: number): readonly string[] {
    const window = this.perDay[weekday];
    return window ? HALF_HOURS.filter((time) => time > window.startTime) : [];
  }

  // As setStart: an end no longer after the start moves to the first time that is.
  setDayStart(weekday: number, time: string): void {
    const window = this.perDay[weekday];
    if (!window) return;
    window.startTime = time;
    if (window.endTime <= time) window.endTime = this.endOptionsFor(weekday)[0];
  }

  setDayEnd(weekday: number, time: string): void {
    const window = this.perDay[weekday];
    if (window) window.endTime = time;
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

  // One time of the form, by field: the window every day shares (weekday
  // undefined) or one day's. The time picker reads and sets through these,
  // so it never chooses between the lists and setters above itself.
  timeOptions(field: HoursField, weekday?: number): readonly string[] {
    if (field === 'start') return this.startOptions;
    return weekday === undefined ? this.endOptions : this.endOptionsFor(weekday);
  }

  // Null for a closed day: it has no times.
  selectedTime(field: HoursField, weekday?: number): string | null {
    const window =
      weekday === undefined
        ? { startTime: this.startTime, endTime: this.endTime }
        : this.perDay[weekday];
    if (!window) return null;
    return field === 'start' ? window.startTime : window.endTime;
  }

  setTime(field: HoursField, weekday: number | undefined, time: string): void {
    if (weekday === undefined) {
      if (field === 'start') this.setStart(time);
      else this.setEnd(time);
    } else if (field === 'start') {
      this.setDayStart(weekday, time);
    } else {
      this.setDayEnd(weekday, time);
    }
  }

  // Sent once, never retried; true once the server stored the hours. A stored
  // save stays submitting (LeavingSubmit).
  async submit(): Promise<boolean> {
    if (this.isSubmitting) return false;
    const seq = ++this.submitSeq;
    this.saving.begin();
    this.error = null;
    const availability = this.sameEveryDay
      ? [...this.days]
          .sort((a, b) => a - b)
          .map((weekday) => ({ weekday, startTime: this.startTime, endTime: this.endTime }))
      : WEEKDAYS.map(({ weekday }) => weekday)
          .sort((a, b) => a - b)
          .flatMap((weekday) => {
            const window = this.perDay[weekday];
            return window ? [{ weekday, ...window }] : [];
          });
    try {
      const response = await replaceOwnAvailability({ availability });
      this.saving.succeeded();
      if (seq !== this.submitSeq) return false;
      availabilityStore.setWorkingHours(response.availability);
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
    this.sameEveryDay = true;
    this.days = [];
    this.startTime = DEFAULT_START;
    this.endTime = DEFAULT_END;
    this.perDay = closedWeek();
    this.saving.reset();
    this.error = null;
  }
}

export const workingHoursFormStore = new WorkingHoursFormStore();
authStore.onSignOut(() => workingHoursFormStore.reset());
