import { makeAutoObservable, runInAction } from 'mobx';

import { proposeQuote } from '@/api/requests';
import { LeavingSubmit } from '@/helpers/LeavingSubmit';
import { ApiError, toUserMessage } from '@/lib/apiClient';
import { CONFLICT_CODE, VALIDATION_CODE } from '@/lib/enums';
import { formatPrice, isFree, isPrice, quotePriceProblem, returnPriceProblem } from '@/lib/price';
import { authStore } from '@/stores/auth/AuthStore';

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

// How a return visit is priced: done for nothing, or below the original.
export const RETURN_PRICING = {
  FREE: 'free',
  LOWER: 'lower',
} as const;

export type ReturnPricing = (typeof RETURN_PRICING)[keyof typeof RETURN_PRICING];

export const PICK_PRICING_MESSAGE = 'Choose Free or a lower price';
export const ONLY_FREE_MESSAGE = 'This return visit can only be free.';

// The server's cap on a refused return-visit price, worded; its cap is the
// original's price (error.details.cap).
function returnPriceRefusal(err: unknown): string | null {
  if (!(err instanceof ApiError) || err.code !== VALIDATION_CODE.RETURN_VISIT_PRICE) return null;
  const cap = err.details?.cap;
  if (cap === undefined || !isPrice(cap)) return toUserMessage(err);
  return isFree(cap) ? ONLY_FREE_MESSAGE : `Enter less than ${formatPrice(cap)}, or choose Free`;
}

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
// revised one mid-job, which also needs a reason. On a return visit, first or
// revised, it is Free or a lower price below the original's (cap). The
// fields' problems show from the first Send. Sent once, never retried; the
// job screen shows the result when it refetches on focus. User-scoped, so it
// is cleared on sign-out.
export class QuoteFormStore {
  jobId: string | null = null;
  isRevision = false;
  // The original's price on a return visit; null on a normal request.
  cap: string | null = null;
  pricing: ReturnPricing | null = null;
  price = '';
  reason = '';
  showErrors = false;
  // The server's refusal of the lower price, shown on the field until it changes.
  priceRefusal: string | null = null;
  readonly saving = new LeavingSubmit();
  error: string | null = null;
  // Only the newest submit may write its result.
  private submitSeq = 0;
  // The server took what the fields hold.
  private sent = false;

  constructor() {
    // priceProblem is read by priceError, so it stays a plain (tracked) method.
    makeAutoObservable<this, 'submitSeq' | 'sent' | 'priceProblem'>(this, {
      submitSeq: false,
      sent: false,
      priceProblem: false,
    });
  }

  get isSubmitting(): boolean {
    return this.saving.isSubmitting;
  }

  // A cap of 0: the original was free, so this one is too, with no choice.
  get onlyFree(): boolean {
    return this.cap !== null && isFree(this.cap);
  }

  // The price field shows on a normal request, or for a lower price.
  get showsPrice(): boolean {
    return this.cap === null || this.pricing === RETURN_PRICING.LOWER;
  }

  get pricingError(): string | undefined {
    return this.showErrors && this.cap !== null && this.pricing === null
      ? PICK_PRICING_MESSAGE
      : undefined;
  }

  get priceError(): string | undefined {
    if (this.priceRefusal !== null) return this.priceRefusal;
    return this.showErrors ? this.priceProblem() : undefined;
  }

  get reasonError(): string | undefined {
    if (!this.showErrors || !this.isRevision) return undefined;
    const length = this.reason.trim().length;
    if (length === 0) return REASON_MISSING_MESSAGE;
    return length > REVISION_REASON_MAX ? REASON_TOO_LONG_MESSAGE : undefined;
  }

  // Another job, or one whose quote was sent, starts from empty fields; the
  // same job keeps what was typed. isRevision follows the job each time, since
  // it may have moved on.
  // The cap follows the job too.
  open(jobId: string, isRevision: boolean, cap: string | null): void {
    if (jobId !== this.jobId || this.sent) {
      this.clear();
      this.jobId = jobId;
    }
    this.isRevision = isRevision;
    this.cap = cap;
    if (cap === null) this.pricing = null;
    else if (isFree(cap)) this.pricing = RETURN_PRICING.FREE;
    this.saving.open();
    this.error = null;
  }

  choosePricing(pricing: ReturnPricing): void {
    if (this.onlyFree) return;
    this.pricing = pricing;
    this.priceRefusal = null;
  }

  setPrice(text: string): void {
    this.price = text;
    this.priceRefusal = null;
  }

  setReason(text: string): void {
    this.reason = text;
  }

  // True when the server took the quote.
  async submit(): Promise<boolean> {
    const id = this.jobId;
    if (id === null || this.isSubmitting) return false;
    this.showErrors = true;
    this.priceRefusal = null;
    if (
      this.pricingError !== undefined ||
      this.priceProblem() !== undefined ||
      this.reasonError !== undefined
    ) {
      return false;
    }
    const price = this.pricing === RETURN_PRICING.FREE ? '0' : this.price.trim();
    const body = this.isRevision ? { price, reason: this.reason.trim() } : { price };
    const seq = ++this.submitSeq;
    this.saving.begin();
    this.error = null;
    try {
      await proposeQuote(id, body);
      this.saving.succeeded();
      if (seq !== this.submitSeq) return false;
      // The screen leaves as it is (LeavingSubmit); the next open() empties
      // the fields.
      this.sent = true;
      return true;
    } catch (err) {
      runInAction(() => {
        this.saving.failed();
        if (seq !== this.submitSeq) return;
        const refusal = returnPriceRefusal(err);
        if (refusal !== null && this.pricing === RETURN_PRICING.LOWER) {
          this.priceRefusal = refusal;
        } else {
          this.error = refusal ?? submitErrorMessage(err);
        }
      });
      return false;
    }
  }

  // What is wrong with the typed price, whether or not Send was tried.
  private priceProblem(): string | undefined {
    if (this.cap === null) return quotePriceProblem(this.price);
    return this.pricing === RETURN_PRICING.LOWER
      ? returnPriceProblem(this.price, this.cap)
      : undefined;
  }

  reset(): void {
    this.submitSeq++;
    this.jobId = null;
    this.saving.reset();
    this.clear();
  }

  private clear(): void {
    this.sent = false;
    this.isRevision = false;
    this.cap = null;
    this.pricing = null;
    this.price = '';
    this.reason = '';
    this.showErrors = false;
    this.priceRefusal = null;
    this.error = null;
  }
}

export const quoteFormStore = new QuoteFormStore();
authStore.onSignOut(() => quoteFormStore.reset());
