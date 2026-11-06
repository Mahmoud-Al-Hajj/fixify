import { makeAutoObservable, runInAction } from 'mobx';

import { proposeQuote } from '@/api/requests';
import { ApiError, toUserMessage } from '@/lib/apiClient';
import { CONFLICT_CODE } from '@/lib/enums';
import { quotePriceProblem } from '@/lib/price';
import { authStore } from '@/stores/AuthStore';

export const QUOTE_NOT_SENT_MESSAGE =
  "This job changed, so the quote wasn't sent. Go back to see it.";

// A 409 means the job moved on since the provider opened it: the customer
// cancelled, or a quote is already waiting.
function submitErrorMessage(err: unknown): string {
  if (
    err instanceof ApiError &&
    err.status === 409 &&
    (err.code === CONFLICT_CODE.CONFLICT || err.code === CONFLICT_CODE.INVALID_TRANSITION)
  ) {
    return QUOTE_NOT_SENT_MESSAGE;
  }
  return toUserMessage(err);
}

// The price a provider is about to quote for one job. The field's problem
// shows from the first Send. Sent once, never retried; the job screen shows
// the result when it refetches on focus. User-scoped, so it is cleared on
// sign-out.
export class QuoteFormStore {
  jobId: string | null = null;
  price = '';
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

  // Another job starts from an empty field; the same job keeps what was typed.
  open(jobId: string): void {
    if (jobId !== this.jobId) {
      this.clear();
      this.jobId = jobId;
    }
    this.error = null;
  }

  setPrice(text: string): void {
    this.price = text;
  }

  // True when the server took the quote.
  async submit(): Promise<boolean> {
    const id = this.jobId;
    if (id === null || this.isSubmitting) return false;
    this.showErrors = true;
    if (quotePriceProblem(this.price) !== undefined) return false;
    const seq = ++this.submitSeq;
    this.isSubmitting = true;
    this.error = null;
    try {
      await proposeQuote(id, { price: this.price.trim() });
      if (seq !== this.submitSeq) return false;
      runInAction(() => {
        this.price = '';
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
    this.price = '';
    this.showErrors = false;
    this.isSubmitting = false;
    this.error = null;
  }
}

export const quoteFormStore = new QuoteFormStore();
authStore.onSignOut(() => quoteFormStore.reset());
