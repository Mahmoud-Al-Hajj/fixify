import { makeAutoObservable, runInAction } from 'mobx';

import {
  conflictingRequestId,
  createRequest,
  getReturnMatch,
  type BookingWhere,
  type ReturnOf,
  type ServiceRequest,
} from '@/api/requests';
import { ApiError, toUserMessage, VALIDATION_FAILED_CODE } from '@/lib/apiClient';
import { formatDayAtTime } from '@/lib/dateTime';
import { isInLebanonBounds, roundPoint, type GeoPoint } from '@/lib/geo';
import { confirmHaptic } from '@/lib/haptics';
import { SESSION_ALREADY_BOOKED_CODE } from '@/api/intake';
import { CONFLICT_CODE } from '@/lib/enums';
import { formatPrice, isFree } from '@/lib/price';
import { isWellFormedReturnOf } from '@/lib/requestShape';
import { authStore } from '@/stores/auth/AuthStore';
import {
  PROVIDER_NOT_FOUND_MESSAGE,
  type BookingDraft,
} from '@/stores/booking/ProviderProfileStore';

// Limits mirror fixify-server src/routes/requests.schema.ts (bookingBase and
// fromSearchSchema, all trimmed), so a booking that passes here isn't refused
// for its fields there.
const MAX_DESCRIPTION_LENGTH = 2000;
const MAX_ADDRESS_LENGTH = 300;
export const MAX_DIRECTIONS_LENGTH = 300;
// The directions' "n/300" shows from here, as the limit nears.
const DIRECTIONS_COUNT_FROM = 250;

// The fields are checked here first, and the profile hides booking yourself
// and trades the provider doesn't offer, so a 400 left over means the time
// has passed (src/libraries/request-booking.ts assertBookable).
const NOT_ACCEPTING_MESSAGE = "This provider isn't taking new jobs right now.";
const STALE_MESSAGE = "We couldn't book this time. Go back and choose a time again.";
const SESSION_BOOKED_MESSAGE = 'This problem has already been booked.';

// The words for a time that clashes, also on the profile, a job's change of
// time and a reschedule. SLOT_HELD: the provider's booked visit or a quote
// out holds it (fixify-server src/libraries/slot-reservation.ts).
export const SLOT_HELD_MESSAGE = 'This time was just taken. Go back and choose another time.';
// CUSTOMER_TIME_CONFLICT, or a slot marked with the customer's own booking.
export const OWN_BOOKING_MESSAGE = 'You already have a booking at this time.';

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === SESSION_ALREADY_BOOKED_CODE) return SESSION_BOOKED_MESSAGE;
    if (err.code === CONFLICT_CODE.SLOT_HELD) return SLOT_HELD_MESSAGE;
    if (err.code === CONFLICT_CODE.CUSTOMER_TIME_CONFLICT) return OWN_BOOKING_MESSAGE;
    if (err.status === 409) return NOT_ACCEPTING_MESSAGE;
    if (err.status === 404) return PROVIDER_NOT_FOUND_MESSAGE;
    if (err.code === VALIDATION_FAILED_CODE) return STALE_MESSAGE;
  }
  return toUserMessage(err);
}

// Booking a time chosen on a provider's profile: the draft, the customer's
// description, address and urgency, and the request the server created.
// User-scoped (it holds the customer's address), so it is cleared on sign-out.
export class BookingFormStore {
  draft: BookingDraft | null = null;
  description = '';
  address = '';
  // Where on the map, from the picker; optional, as are the directions.
  pin: GeoPoint | null = null;
  // Directions for the provider: building, floor, a landmark.
  addressDetails = '';
  isUrgent = false;
  // Field errors show from the first attempt to book.
  showErrors = false;
  isSubmitting = false;
  error: string | null = null;
  // The customer's own booking at an overlapping time, from a
  // CUSTOMER_TIME_CONFLICT; the screen offers to open it.
  conflictRequestId: string | null = null;
  // Set only from the server's 201; the screen shows success from this.
  created: ServiceRequest | null = null;
  // The customer's job with this provider in this trade, completed under
  // 24 h ago, that this booking may be a return visit for; null when none.
  returnMatch: ReturnOf | null = null;
  isCheckingMatch = false;
  matchError: string | null = null;
  // The answer to "Is this about that job?"; null until answered.
  isReturnVisit: boolean | null = null;
  // Bumped by reset, so a booking still in flight never lands afterwards.
  private submitSeq = 0;
  private matchSeq = 0;

  constructor() {
    makeAutoObservable<this, 'submitSeq' | 'matchSeq'>(this, {
      submitSeq: false,
      matchSeq: false,
    });
  }

  get hasDraft(): boolean {
    return this.draft !== null;
  }

  // From a session, the server writes the description from the customer's
  // own messages, so the form doesn't ask for one.
  get isFromSession(): boolean {
    return this.draft !== null && this.draft.intakeSessionId !== null;
  }

  get problems(): {
    description?: string;
    address?: string;
    addressDetails?: string;
    returnVisit?: string;
  } {
    const description = this.description.trim();
    const address = this.address.trim();
    return {
      returnVisit:
        this.returnMatch !== null && this.isReturnVisit === null
          ? 'Answer the question above'
          : undefined,
      addressDetails:
        this.addressDetails.trim().length > MAX_DIRECTIONS_LENGTH
          ? `Directions must be ${MAX_DIRECTIONS_LENGTH} characters or fewer`
          : undefined,
      description: this.isFromSession
        ? undefined
        : !description
          ? 'Describe the problem'
          : description.length > MAX_DESCRIPTION_LENGTH
            ? `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`
            : undefined,
      address: !address
        ? 'Address is required'
        : address.length > MAX_ADDRESS_LENGTH
          ? `Address must be ${MAX_ADDRESS_LENGTH} characters or fewer`
          : undefined,
    };
  }

  get descriptionError(): string | undefined {
    return this.showErrors ? this.problems.description : undefined;
  }

  get addressError(): string | undefined {
    return this.showErrors ? this.problems.address : undefined;
  }

  get addressDetailsError(): string | undefined {
    return this.showErrors ? this.problems.addressDetails : undefined;
  }

  // "263/300" as the directions near the limit, else nothing.
  get directionsCount(): string | undefined {
    const { length } = this.addressDetails;
    return length >= DIRECTIONS_COUNT_FROM ? `${length}/${MAX_DIRECTIONS_LENGTH}` : undefined;
  }

  get returnVisitError(): string | undefined {
    return this.showErrors ? this.problems.returnVisit : undefined;
  }

  get isValid(): boolean {
    return Object.values(this.problems).every((problem) => problem === undefined);
  }

  // "Is this about the Plumber job Ali finished on Mon 30 Nov at 14:00?"
  get returnQuestion(): string | null {
    const { draft, returnMatch } = this;
    if (draft === null || returnMatch === null) return null;
    return `Is this about the ${draft.categoryName} job ${draft.providerName} finished on ${formatDayAtTime(returnMatch.completedAt)}?`;
  }

  // Under the question once answered Yes.
  get returnVisitHint(): string | null {
    const { draft, returnMatch } = this;
    if (draft === null || returnMatch === null || this.isReturnVisit !== true) return null;
    return isFree(returnMatch.price)
      ? `${draft.providerName} will be asked to do it for free.`
      : `${draft.providerName} will be asked to do it for free or for less than ${formatPrice(returnMatch.price)}.`;
  }

  // The sent screen's line under "Request sent", from the server's 201: a
  // Yes the server didn't link (the 24 h passed, or another return visit to
  // that job is open) is said, never hidden.
  get sentLine(): string | null {
    const { draft, created, returnMatch } = this;
    if (draft === null || created === null) return null;
    if (this.isReturnVisit !== true || returnMatch === null) {
      return `${draft.providerName} will reply with a quote.`;
    }
    if (created.returnOfRequestId === null) {
      return 'Sent as a normal request: the earlier job can no longer take a return visit.';
    }
    return isFree(returnMatch.price)
      ? `${draft.providerName} will reply with a free quote.`
      : `${draft.providerName} will reply with a quote: free or less than ${formatPrice(returnMatch.price)}.`;
  }

  // Starts booking a time from the profile. Choosing another time keeps what
  // the customer typed; after a booking went through, the next starts empty.
  // A session's suggested urgency applies once, when that session first
  // arrives, so unticking Urgent survives choosing another time.
  // The return match is per provider and trade: another of either asks again.
  begin(draft: BookingDraft, suggestedUrgent = false): void {
    if (this.created !== null) this.clearForm();
    const isNewSession =
      draft.intakeSessionId !== null && draft.intakeSessionId !== this.draft?.intakeSessionId;
    if (isNewSession) this.isUrgent = suggestedUrgent;
    if (
      draft.providerId !== this.draft?.providerId ||
      draft.categoryId !== this.draft?.categoryId
    ) {
      this.clearMatch();
    }
    this.draft = draft;
    this.error = null;
    this.conflictRequestId = null;
    this.showErrors = false;
  }

  setDescription(value: string): void {
    this.description = value;
  }

  setAddress(value: string): void {
    this.address = value;
  }

  setAddressDetails(value: string): void {
    this.addressDetails = value;
  }

  // The map keeps its centre inside the bounds; a point outside is ignored.
  setPin(point: GeoPoint): void {
    if (!isInLebanonBounds(point)) return;
    this.pin = roundPoint(point);
  }

  toggleUrgent(): void {
    this.isUrgent = !this.isUrgent;
  }

  answerReturnVisit(isReturnVisit: boolean): void {
    if (this.returnMatch !== null) this.isReturnVisit = isReturnVisit;
  }

  // On opening the form, and on Retry. The same job matched again keeps its
  // answer; another job, or none, clears it. A failed check leaves booking
  // open as a normal request.
  async loadReturnMatch(): Promise<void> {
    const { draft } = this;
    if (draft === null || this.created !== null) return;
    const seq = ++this.matchSeq;
    this.isCheckingMatch = true;
    this.matchError = null;
    try {
      const { match } = await getReturnMatch(draft.providerId, draft.categoryId);
      if (seq !== this.matchSeq) return;
      if (!isWellFormedReturnOf(match)) {
        throw new Error('GET /requests/return-match returned a malformed price or time');
      }
      runInAction(() => {
        if (match?.requestId !== this.returnMatch?.requestId) this.isReturnVisit = null;
        this.returnMatch = match;
      });
    } catch {
      if (seq !== this.matchSeq) return;
      runInAction(() => {
        this.matchError = `Couldn't check for a recent job with ${draft.providerName}.`;
      });
    } finally {
      if (seq === this.matchSeq) {
        runInAction(() => {
          this.isCheckingMatch = false;
        });
      }
    }
  }

  // One booking at a time: a second tap while one is in flight does nothing,
  // since the server accepts identical requests. A failure keeps the form.
  // Nor while the return match is checked: the question may still appear.
  async submit(): Promise<void> {
    const { draft } = this;
    if (draft === null || this.isSubmitting || this.isCheckingMatch || this.created !== null) {
      return;
    }
    this.showErrors = true;
    if (!this.isValid) return;
    const seq = ++this.submitSeq;
    this.isSubmitting = true;
    this.error = null;
    this.conflictRequestId = null;
    try {
      const { pin } = this;
      const addressDetails = this.addressDetails.trim();
      // Both coordinates or neither; blank directions are left out.
      const where: BookingWhere =
        pin !== null ? { latitude: pin.latitude, longitude: pin.longitude } : {};
      if (addressDetails !== '') where.addressDetails = addressDetails;
      const base = {
        ...where,
        providerId: draft.providerId,
        categoryId: draft.categoryId,
        addressText: this.address.trim(),
        requestedStart: draft.start,
        isUrgent: this.isUrgent,
        // Only on Yes; the server links it only if the match still holds.
        ...(this.isReturnVisit === true ? { isReturnVisit: true } : {}),
      };
      const { request } = await createRequest(
        draft.intakeSessionId !== null
          ? { ...base, intakeSessionId: draft.intakeSessionId }
          : {
              ...base,
              description: this.description.trim(),
              estimatedDurationMinutes: draft.durationMinutes,
            },
      );
      if (seq !== this.submitSeq) return;
      // Only once the server has the booking; never on a refusal.
      confirmHaptic();
      runInAction(() => {
        this.created = request;
      });
    } catch (err) {
      if (seq !== this.submitSeq) return;
      runInAction(() => {
        this.error = errorMessage(err);
        this.conflictRequestId = conflictingRequestId(err);
      });
    } finally {
      if (seq === this.submitSeq) {
        runInAction(() => {
          this.isSubmitting = false;
        });
      }
    }
  }

  // When the booking screen is gone. After a booking went through, the next
  // one starts over; before that, the form is kept for choosing another time.
  leave(): void {
    if (this.created !== null) this.reset();
  }

  // On sign-out, and on leaving after a booking.
  reset(): void {
    this.submitSeq++;
    this.draft = null;
    this.clearForm();
  }

  private clearForm(): void {
    this.description = '';
    this.address = '';
    this.pin = null;
    this.addressDetails = '';
    this.isUrgent = false;
    this.showErrors = false;
    this.isSubmitting = false;
    this.error = null;
    this.conflictRequestId = null;
    this.created = null;
    this.clearMatch();
  }

  private clearMatch(): void {
    this.matchSeq++;
    this.returnMatch = null;
    this.isCheckingMatch = false;
    this.matchError = null;
    this.isReturnVisit = null;
  }
}

export const bookingFormStore = new BookingFormStore();
authStore.onSignOut(() => bookingFormStore.reset());
