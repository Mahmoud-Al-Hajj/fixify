import { makeAutoObservable, runInAction } from 'mobx';

import { getProvider, listProviderSlots, type ProviderDetails, type Slot } from '@/api/providers';
import { PullState } from '@/helpers/PullState';
import { ApiError, toUserMessage } from '@/lib/apiClient';
import { isWallClock } from '@/lib/dateTime';
import { openDialer } from '@/lib/phone';
import { isPrice } from '@/lib/price';
import { authStore } from '@/stores/auth/AuthStore';

// Job lengths the customer can ask for times for; 60 is the server's default
// (fixify-server src/constants/booking.ts DEFAULT_VISIT_MINUTES).
export const SLOT_DURATIONS = [60, 120, 180, 240] as const;
export type SlotDuration = (typeof SLOT_DURATIONS)[number];
export const DEFAULT_DURATION: SlotDuration = 60;

function isSlotDuration(minutes: number): boolean {
  return (SLOT_DURATIONS as readonly number[]).includes(minutes);
}

// Also the profile screen's copy for a route id that isn't a provider id.
export const PROVIDER_NOT_FOUND_MESSAGE = "This provider couldn't be found.";

// Checked when a response arrives, so a price or time the formatters would
// refuse becomes this store's error instead of a throw while rendering.
function isWellFormedProfile({ categories, reviews }: ProviderDetails): boolean {
  return (
    categories.every(({ baseRate }) => baseRate === null || isPrice(baseRate)) &&
    reviews.every(({ createdAt }) => isWallClock(createdAt))
  );
}

// A missing conflictRequestId would read as a clash, so it is checked too.
export function isWellFormedSlot({ start, end, conflictRequestId }: Slot): boolean {
  return (
    isWallClock(start) &&
    isWallClock(end) &&
    (conflictRequestId === null || typeof conflictRequestId === 'string')
  );
}

// The customer's own booking this slot overlaps, other than ownJobId (the
// job whose time is being moved never clashes with itself); null when none.
export function slotClash(slot: Slot, ownJobId: string | null): string | null {
  return slot.conflictRequestId === ownJobId ? null : slot.conflictRequestId;
}

// The starts of the slots that clash, for the picker's marks.
export function clashingStarts(slots: readonly Slot[], ownJobId: string | null): Set<string> {
  return new Set(
    slots.filter((slot) => slotClash(slot, ownJobId) !== null).map(({ start }) => start),
  );
}

function errorMessage(err: unknown): string {
  return err instanceof ApiError && err.status === 404
    ? PROVIDER_NOT_FOUND_MESSAGE
    : toUserMessage(err);
}

// What the customer chose on the profile: who, which trade, when and for how
// long. BookingFormStore books it.
export interface BookingDraft {
  providerId: string;
  providerName: string;
  categoryId: number;
  categoryName: string;
  start: string;
  end: string;
  durationMinutes: number;
  // Set when booking from an intake session.
  intakeSessionId: string | null;
}

export interface SlotDay {
  // The date part of the slots' start, "YYYY-MM-DD".
  date: string;
  slots: Slot[];
}

// Slots grouped by day, in the server's (chronological) order. The date is
// read from the wall-clock string; nothing is converted.
export function groupSlotsByDay(slots: readonly Slot[]): SlotDay[] {
  const days: SlotDay[] = [];
  for (const slot of slots) {
    const date = slotDate(slot.start);
    const last = days[days.length - 1];
    if (last?.date === date) {
      last.slots.push(slot);
    } else {
      days.push({ date, slots: [slot] });
    }
  }
  return days;
}

// The day whose times are shown: the chosen one while it still has times,
// otherwise the first; null when there are none.
export function pickShownDay(days: readonly SlotDay[], date: string | null): SlotDay | null {
  return days.find((day) => day.date === date) ?? days[0] ?? null;
}

// A day with more times than this shows only the first ones until "Show all".
export const COLLAPSED_TIMES = 6;

export interface ShownTimes {
  // The shown day's times on screen.
  slots: Slot[];
  // How many more the day has; 0 when all are on screen.
  hiddenCount: number;
}

// The shown day's times: all of them once expanded, or when the chosen time
// is past the first COLLAPSED_TIMES, so a choice is never hidden.
export function pickShownTimes(
  day: SlotDay | null,
  expanded: boolean,
  selectedStart: string | null,
): ShownTimes {
  if (day === null) return { slots: [], hiddenCount: 0 };
  const selectedIndex = day.slots.findIndex(({ start }) => start === selectedStart);
  if (expanded || day.slots.length <= COLLAPSED_TIMES || selectedIndex >= COLLAPSED_TIMES) {
    return { slots: day.slots, hiddenCount: 0 };
  }
  return {
    slots: day.slots.slice(0, COLLAPSED_TIMES),
    hiddenCount: day.slots.length - COLLAPSED_TIMES,
  };
}

// The date part of a wall-clock time, "YYYY-MM-DD"; nothing is converted.
export function slotDate(start: string): string {
  return start.slice(0, 10);
}

// One provider's public profile and the times they are free for a job of
// the chosen length. User-scoped (it holds the provider's phone number), so
// it is cleared on sign-out. The profile and the slots load separately, each
// with its own sequence guard.
export class ProviderProfileStore {
  providerId: string | null = null;
  profile: ProviderDetails | null = null;
  isLoading = false;
  readonly pull = new PullState();
  error: string | null = null;
  // One of SLOT_DURATIONS, or a session's fixed length.
  durationMinutes: number = DEFAULT_DURATION;
  slots: Slot[] = [];
  slotsLoading = false;
  slotsLoaded = false;
  slotsError: string | null = null;
  // The server refused slots because the provider isn't taking jobs.
  notAccepting = false;
  // The start of the slot the customer chose to book; one of `slots`.
  selectedSlotStart: string | null = null;
  // The day the customer is looking at; see shownDay.
  selectedDate: string | null = null;
  // The day whose times are all shown; another day starts collapsed.
  expandedDate: string | null = null;
  callError: string | null = null;
  // Only the newest load of each kind may write its result.
  private profileSeq = 0;
  private slotsSeq = 0;

  constructor() {
    makeAutoObservable<this, 'profileSeq' | 'slotsSeq'>(this, {
      profileSeq: false,
      slotsSeq: false,
    });
  }

  // Loaded and no free time in the horizon.
  get isSlotsEmpty(): boolean {
    return this.slotsLoaded && this.slots.length === 0;
  }

  get slotsByDay(): SlotDay[] {
    return groupSlotsByDay(this.slots);
  }

  get shownDay(): SlotDay | null {
    return pickShownDay(this.slotsByDay, this.selectedDate);
  }

  get shownTimes(): ShownTimes {
    const day = this.shownDay;
    return pickShownTimes(day, day?.date === this.expandedDate, this.selectedSlotStart);
  }

  // The provider's "from" price for one of their trades; null when they set
  // none or don't offer it.
  rateFor(categoryId: number): string | null {
    return this.profile?.categories.find(({ id }) => id === categoryId)?.baseRate ?? null;
  }

  get selectedSlot(): Slot | null {
    return this.slots.find(({ start }) => start === this.selectedSlotStart) ?? null;
  }

  get hasSelection(): boolean {
    return this.selectedSlot !== null;
  }

  // The starts of the shown times that clash with the customer's own
  // bookings. ownJobId: the job whose time is being changed, which never
  // clashes with itself. A method, as canBook.
  clashingStarts(ownJobId: string | null): ReadonlySet<string> {
    return clashingStarts(this.slots, ownJobId);
  }

  // The customer's own booking the chosen time clashes with; null when none.
  selectedClash(ownJobId: string | null): string | null {
    const { selectedSlot } = this;
    return selectedSlot === null ? null : slotClash(selectedSlot, ownJobId);
  }

  // A provider looking at their own profile.
  get isOwnProfile(): boolean {
    return this.profile !== null && this.profile.id === authStore.user?.id;
  }

  // Whether this profile can be booked for the searched trade: one the
  // provider offers, and not by the provider themselves (the server refuses
  // both with a 400).
  canBook(categoryId: number | null): boolean {
    return (
      categoryId !== null &&
      !this.isOwnProfile &&
      this.profile?.categories.some(({ id }) => id === categoryId) === true
    );
  }

  // The chosen slot as a booking, at the chosen length; null until a slot is
  // chosen on a profile that canBook.
  bookingDraft(
    categoryId: number | null,
    intakeSessionId: string | null = null,
  ): BookingDraft | null {
    const { profile, selectedSlot } = this;
    const category = profile?.categories.find(({ id }) => id === categoryId);
    if (profile === null || selectedSlot === null || !category || !this.canBook(categoryId)) {
      return null;
    }
    return {
      providerId: profile.id,
      providerName: profile.fullName,
      categoryId: category.id,
      categoryName: category.name,
      start: selectedSlot.start,
      end: selectedSlot.end,
      durationMinutes: this.durationMinutes,
      intakeSessionId,
    };
  }

  selectSlot(start: string): void {
    if (this.slots.some((slot) => slot.start === start)) {
      this.selectedSlotStart = start;
      this.selectedDate = slotDate(start);
    }
  }

  // Another day drops a time chosen on the one before, so the button never
  // books a time that isn't on screen.
  selectDay(date: string): void {
    this.selectedDate = date;
    if (this.selectedSlotStart !== null && slotDate(this.selectedSlotStart) !== date) {
      this.selectedSlotStart = null;
    }
  }

  showAllTimes(): void {
    this.expandedDate = this.shownDay?.date ?? null;
  }

  // Runs on every focus. Another provider starts from nothing, at the
  // default length. A session booking fixes the length; without one, a length
  // left over from a session falls back to the default.
  open(providerId: string, fixedDuration: number | null = null): Promise<void> {
    if (providerId !== this.providerId) {
      this.clear();
      this.providerId = providerId;
    }
    const duration =
      fixedDuration ??
      (isSlotDuration(this.durationMinutes) ? this.durationMinutes : DEFAULT_DURATION);
    if (duration !== this.durationMinutes) {
      this.durationMinutes = duration;
      this.clearSlots();
    }
    return this.refresh();
  }

  async refresh(): Promise<void> {
    await Promise.all([this.loadProfile(), this.loadSlots()]);
  }

  setDuration(durationMinutes: SlotDuration): Promise<void> {
    if (durationMinutes === this.durationMinutes) return Promise.resolve();
    this.durationMinutes = durationMinutes;
    this.clearSlots();
    return this.loadSlots();
  }

  async call(): Promise<void> {
    if (this.profile === null) return;
    const { phone } = this.profile;
    this.callError = null;
    try {
      await openDialer(phone);
    } catch {
      runInAction(() => {
        this.callError = `Couldn't open your phone app. The number is ${phone}.`;
      });
    }
  }

  reset(): void {
    this.profileSeq++;
    this.slotsSeq++;
    this.providerId = null;
    this.clear();
  }

  private clear(): void {
    this.profile = null;
    this.isLoading = false;
    this.error = null;
    this.durationMinutes = DEFAULT_DURATION;
    this.clearSlots();
    this.slotsLoading = false;
    this.slotsError = null;
    this.notAccepting = false;
    this.callError = null;
  }

  // A new length (or provider) is a new list, so no slot stays chosen.
  private clearSlots(): void {
    this.slots = [];
    this.slotsLoaded = false;
    this.selectedSlotStart = null;
    this.selectedDate = null;
    this.expandedDate = null;
  }

  private async loadProfile(): Promise<void> {
    const id = this.providerId;
    if (id === null) return;
    const seq = ++this.profileSeq;
    this.isLoading = true;
    this.error = null;
    try {
      const { provider } = await getProvider(id);
      if (seq !== this.profileSeq) return;
      if (!isWellFormedProfile(provider)) {
        throw new Error('GET /providers/:id returned a malformed price or time');
      }
      runInAction(() => {
        this.profile = provider;
      });
    } catch (err) {
      if (seq !== this.profileSeq) return;
      runInAction(() => {
        this.error = errorMessage(err);
      });
    } finally {
      if (seq === this.profileSeq) {
        runInAction(() => {
          this.isLoading = false;
        });
      }
    }
  }

  private async loadSlots(): Promise<void> {
    const { providerId: id, durationMinutes } = this;
    if (id === null) return;
    const seq = ++this.slotsSeq;
    this.slotsLoading = true;
    this.slotsError = null;
    try {
      const { slots } = await listProviderSlots(id, durationMinutes);
      if (seq !== this.slotsSeq) return;
      if (!slots.every(isWellFormedSlot)) {
        throw new Error('GET /providers/:id/slots returned a malformed time');
      }
      runInAction(() => {
        this.slots = slots;
        this.slotsLoaded = true;
        this.notAccepting = false;
        // A refetch keeps the choice only while that time is still offered.
        if (!slots.some(({ start }) => start === this.selectedSlotStart)) {
          this.selectedSlotStart = null;
        }
      });
    } catch (err) {
      if (seq !== this.slotsSeq) return;
      runInAction(() => {
        // Nothing shown can be booked while the slots failed.
        this.selectedSlotStart = null;
        if (err instanceof ApiError && err.status === 409) {
          this.notAccepting = true;
        } else {
          this.notAccepting = false;
          this.slotsError = errorMessage(err);
        }
      });
    } finally {
      if (seq === this.slotsSeq) {
        runInAction(() => {
          this.slotsLoading = false;
        });
      }
    }
  }
}

export const providerProfileStore = new ProviderProfileStore();
authStore.onSignOut(() => providerProfileStore.reset());
