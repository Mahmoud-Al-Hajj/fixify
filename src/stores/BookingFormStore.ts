import { makeAutoObservable, runInAction } from 'mobx';

import { createRequest, type ServiceRequest } from '@/api/requests';
import { ApiError, toUserMessage, VALIDATION_FAILED_CODE } from '@/lib/apiClient';
import { isInLebanonBounds, roundPoint, type GeoPoint } from '@/lib/geo';
import { SESSION_ALREADY_BOOKED_CODE } from '@/api/intake';
import { CONFLICT_CODE } from '@/lib/enums';
import { authStore } from '@/stores/AuthStore';
import { PROVIDER_NOT_FOUND_MESSAGE, type BookingDraft } from '@/stores/ProviderProfileStore';

// Limits mirror fixify-server src/routes/requests.schema.ts:52,63 (both
// trimmed), so a booking that passes here isn't refused for its fields there.
const MAX_DESCRIPTION_LENGTH = 2000;
const MAX_ADDRESS_LENGTH = 300;

// The fields are checked here first, and the profile hides booking yourself
// and trades the provider doesn't offer, so a 400 left over means the time
// has passed (src/libraries/requests.ts:113-115).
const NOT_ACCEPTING_MESSAGE = "This provider isn't taking new jobs right now.";
const STALE_MESSAGE = "We couldn't book this time. Go back and choose a time again.";
const SESSION_BOOKED_MESSAGE = 'This problem has already been booked.';

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === SESSION_ALREADY_BOOKED_CODE) return SESSION_BOOKED_MESSAGE;
    // The server's text says whose booking the time overlaps.
    if (err.code === CONFLICT_CODE.TIME_OVERLAP) return toUserMessage(err);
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
  // Where on the map, from the picker. Not sent until the server takes it
  // (M0, M2).
  pin: GeoPoint | null = null;
  isUrgent = false;
  // Field errors show from the first attempt to book.
  showErrors = false;
  isSubmitting = false;
  error: string | null = null;
  // Set only from the server's 201; the screen shows success from this.
  created: ServiceRequest | null = null;
  // Bumped by reset, so a booking still in flight never lands afterwards.
  private submitSeq = 0;

  constructor() {
    makeAutoObservable<this, 'submitSeq'>(this, { submitSeq: false });
  }

  get hasDraft(): boolean {
    return this.draft !== null;
  }

  // From a session, the server writes the description from the customer's
  // own messages, so the form doesn't ask for one.
  get isFromSession(): boolean {
    return this.draft !== null && this.draft.intakeSessionId !== null;
  }

  get problems(): { description?: string; address?: string } {
    const description = this.description.trim();
    const address = this.address.trim();
    return {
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

  get isValid(): boolean {
    return this.problems.description === undefined && this.problems.address === undefined;
  }

  // Starts booking a time from the profile. Choosing another time keeps what
  // the customer typed; after a booking went through, the next starts empty.
  // A session's suggested urgency applies once, when that session first
  // arrives, so unticking Urgent survives choosing another time.
  begin(draft: BookingDraft, suggestedUrgent = false): void {
    if (this.created !== null) this.clearForm();
    const isNewSession =
      draft.intakeSessionId !== null && draft.intakeSessionId !== this.draft?.intakeSessionId;
    if (isNewSession) this.isUrgent = suggestedUrgent;
    this.draft = draft;
    this.error = null;
    this.showErrors = false;
  }

  setDescription(value: string): void {
    this.description = value;
  }

  setAddress(value: string): void {
    this.address = value;
  }

  // The map keeps its centre inside the bounds; a point outside is ignored.
  setPin(point: GeoPoint): void {
    if (!isInLebanonBounds(point)) return;
    this.pin = roundPoint(point);
  }

  toggleUrgent(): void {
    this.isUrgent = !this.isUrgent;
  }

  // One booking at a time: a second tap while one is in flight does nothing,
  // since the server accepts identical requests. A failure keeps the form.
  async submit(): Promise<void> {
    const { draft } = this;
    if (draft === null || this.isSubmitting || this.created !== null) return;
    this.showErrors = true;
    if (!this.isValid) return;
    const seq = ++this.submitSeq;
    this.isSubmitting = true;
    this.error = null;
    try {
      const base = {
        providerId: draft.providerId,
        categoryId: draft.categoryId,
        addressText: this.address.trim(),
        requestedStart: draft.start,
        isUrgent: this.isUrgent,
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
      runInAction(() => {
        this.created = request;
      });
    } catch (err) {
      if (seq !== this.submitSeq) return;
      runInAction(() => {
        this.error = errorMessage(err);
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
    this.isUrgent = false;
    this.showErrors = false;
    this.isSubmitting = false;
    this.error = null;
    this.created = null;
  }
}

export const bookingFormStore = new BookingFormStore();
authStore.onSignOut(() => bookingFormStore.reset());
