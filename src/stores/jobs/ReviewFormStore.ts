import { makeAutoObservable, runInAction } from 'mobx';

import { createReview } from '@/api/requests';
import { ApiError, toUserMessage } from '@/lib/apiClient';
import { CONFLICT_CODE } from '@/lib/enums';
import { authStore } from '@/stores/auth/AuthStore';

// fixify-server src/routes/requests.schema.ts createReviewSchema.
export const REVIEW_COMMENT_MAX = 1000;

export const REVIEW_NOT_SENT_MESSAGE =
  "This job can't be reviewed any more, so the review wasn't sent. Go back to see it.";
export const RATING_MISSING_MESSAGE = 'Pick a rating from 1 to 5 stars';
export const COMMENT_TOO_LONG_MESSAGE = `Keep it to ${REVIEW_COMMENT_MAX.toLocaleString('en-US')} characters or fewer`;

// A 409 means the job can't take a review: it was already reviewed, or it
// isn't completed (fixify-server src/models-db/reviews.ts insertReview).
function submitErrorMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 409 && err.code === CONFLICT_CODE.CONFLICT) {
    return REVIEW_NOT_SENT_MESSAGE;
  }
  return toUserMessage(err);
}

// The customer's review of one completed job: a star rating and an optional
// comment. The fields' problems show from the first Submit. Sent once, never
// retried; the job screen shows the result when it refetches on focus.
// User-scoped, so it is cleared on sign-out.
export class ReviewFormStore {
  jobId: string | null = null;
  rating: number | null = null;
  comment = '';
  showErrors = false;
  isSubmitting = false;
  error: string | null = null;
  // The rating the server took, shown back on the success state.
  sentRating: number | null = null;
  // Only the newest submit may write its result.
  private submitSeq = 0;

  constructor() {
    makeAutoObservable<this, 'submitSeq'>(this, { submitSeq: false });
  }

  get ratingError(): string | undefined {
    return this.showErrors && this.rating === null ? RATING_MISSING_MESSAGE : undefined;
  }

  get commentError(): string | undefined {
    return this.showErrors && this.comment.trim().length > REVIEW_COMMENT_MAX
      ? COMMENT_TOO_LONG_MESSAGE
      : undefined;
  }

  // Another job starts from an empty form; the same job keeps what was entered.
  open(jobId: string): void {
    if (jobId !== this.jobId) {
      this.clear();
      this.jobId = jobId;
    }
    this.error = null;
  }

  setRating(rating: number): void {
    this.rating = rating;
  }

  setComment(text: string): void {
    this.comment = text;
  }

  // True when the server took the review.
  async submit(): Promise<boolean> {
    const id = this.jobId;
    if (id === null || this.isSubmitting) return false;
    this.showErrors = true;
    const { rating } = this;
    if (rating === null || this.commentError !== undefined) return false;
    const comment = this.comment.trim();
    const seq = ++this.submitSeq;
    this.isSubmitting = true;
    this.error = null;
    try {
      await createReview(id, { rating, comment: comment === '' ? null : comment });
      if (seq !== this.submitSeq) return false;
      runInAction(() => {
        this.clear();
        this.sentRating = rating;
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
    this.rating = null;
    this.comment = '';
    this.showErrors = false;
    this.isSubmitting = false;
    this.error = null;
    this.sentRating = null;
  }
}

export const reviewFormStore = new ReviewFormStore();
authStore.onSignOut(() => reviewFormStore.reset());
