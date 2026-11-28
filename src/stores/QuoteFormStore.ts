import { makeAutoObservable, runInAction } from 'mobx';

import { proposeQuote } from '@/api/requests';
import { ApiError, toUserMessage } from '@/lib/apiClient';
import { CONFLICT_CODE } from '@/lib/enums';
import { quotePriceProblem } from '@/lib/price';
import { authStore } from '@/stores/AuthStore';

export const QUOTE_NOT_SENT_MESSAGE =
  "This job changed, so the quote wasn't sent. Go back to see it.";
export const QUOTE_TIME_PASSED_MESSAGE =
  "The customer's time has passed. They need to pick a new time before you can quote.";
// A quote holds the customer's time, so it can't overlap the provider's own
// booked visit or another quote out.
export const QUOTE_TIME_HELD_MESSAGE =
  "You already have a quote out or a booking at this time, so this quote wasn't sent.";

// fixify-server src/routes/requests.schema.ts proposeQuoteSchema.
export const REVISION_REASON_MAX = 500;
export const REASON_MISSING_MESSAGE = 'Say why the price changed';
export const REASON_TOO_LONG_MESSAGE = `Keep it to ${REVISION_REASON_MAX} characters or fewer`;

// A 409 means the job moved on since the provider opened it: the customer
// cancelled, or a quote is already waiting. A first quote is also refused
// once the requested start has passed, or when the time is already held.
function submitErrorMessage(err: unknown): string {
  if (err instanceof ApiError && err.code === CONFLICT_CODE.REQUESTED_START_PASSED) {
    return QUOTE_TIME_PASSED_MESSAGE;
  }
  if (err instanceof ApiError && err.code === CONFLICT_CODE.SLOT_HELD) {
    return QUOTE_TIME_HELD_MESSAGE;
  }
  if (
    err instanceof ApiError &&
    err.status === 409 &&
    (err.code === CONFLICT_CODE.CONFLICT || err.code === CONFLICT_CODE.INVALID_TRANSITION)
  ) {
    return QUOTE_NOT_SENT_MESSAGE;
  }
  return toUserMessage(err);
}

// The price a provider is about to quote for one job: a first quote, or a
// revised one mid-job, which also needs a reason. The fields' problems show
// from the first Send. Sent once, never retried; the job screen shows the
// result when it refetches on focus. User-scoped, so it is cleared on sign-out.
export class QuoteFormStore {
  jobId: string | null = null;
  isRevision = false;
  price = '';
  reason = '';
  showErrors = false;
  isSubmitting = false;
  error: string | null = null;
  // Only the newest submit may write its result.
  private submitSeq = 0;

  constructor() {
    makeAutoObservable<this, 'submitSeq'>(this, { submitSeq: false });
  }

  get priceError(): string | undefined {
    return this.showErrors ? quotePriceProblem(this.price) : undefined;
  }

  get reasonError(): string | undefined {
    if (!this.showErrors || !this.isRevision) return undefined;
    const length = this.reason.trim().length;
    if (length === 0) return REASON_MISSING_MESSAGE;
    return length > REVISION_REASON_MAX ? REASON_TOO_LONG_MESSAGE : undefined;
  }

  // Another job starts from empty fields; the same job keeps what was typed.
  // isRevision follows the job each time, since it may have moved on.
  open(jobId: string, isRevision: boolean): void {
    if (jobId !== this.jobId) {
      this.clear();
      this.jobId = jobId;
    }
    this.isRevision = isRevision;
    this.error = null;
  }

  setPrice(text: string): void {
    this.price = text;
  }

  setReason(text: string): void {
    this.reason = text;
  }

  // True when the server took the quote.
  async submit(): Promise<boolean> {
    const id = this.jobId;
    if (id === null || this.isSubmitting) return false;
    this.showErrors = true;
    if (quotePriceProblem(this.price) !== undefined || this.reasonError !== undefined) {
      return false;
    }
    const price = this.price.trim();
    const body = this.isRevision ? { price, reason: this.reason.trim() } : { price };
    const seq = ++this.submitSeq;
    this.isSubmitting = true;
    this.error = null;
    try {
      await proposeQuote(id, body);
      if (seq !== this.submitSeq) return false;
      runInAction(() => {
        this.price = '';
        this.reason = '';
        this.showErrors = false;
      });
      return true;
    } catch (err) {
      if (seq !== this.submitSeq) return false;
      runInAction(() => {
        this.error = submitErrorMessage(err);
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
    this.jobId = null;
    this.clear();
  }

  private clear(): void {
    this.isRevision = false;
    this.price = '';
    this.reason = '';
    this.showErrors = false;
    this.isSubmitting = false;
    this.error = null;
  }
}

export const quoteFormStore = new QuoteFormStore();
authStore.onSignOut(() => quoteFormStore.reset());
