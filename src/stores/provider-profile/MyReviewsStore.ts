import { makeAutoObservable, runInAction } from 'mobx';

import { getProvider, type PublicReview, type RatingSummary } from '@/api/providers';
import { PullState } from '@/helpers/PullState';
import { toUserMessage } from '@/lib/apiClient';
import { isWallClock } from '@/lib/dateTime';
import { STAR_COUNT } from '@/lib/stars';
import { authStore } from '@/stores/auth/AuthStore';

// fixify-server src/libraries/providers.ts PROFILE_REVIEW_LIMIT.
export const REVIEW_LIST_LIMIT = 20;

// A rating the stars can draw and a date the formatters accept, checked when
// the response arrives so a bad value becomes the store's error, not a throw
// while rendering.
function isWellFormedReview(review: PublicReview): boolean {
  return (
    Number.isInteger(review.rating) &&
    review.rating >= 1 &&
    review.rating <= STAR_COUNT &&
    isWallClock(review.createdAt)
  );
}

// The signed-in provider's own rating and most recent reviews, read from their
// public profile (GET /providers/:id; a provider's id is their user id). The
// rating covers every review; the list holds only the most recent
// (fixify-server src/libraries/providers.ts getProviderProfile). Fetched on every visit
// to the reviews screen. User-scoped, so it is cleared on sign-out.
export class MyReviewsStore {
  rating: RatingSummary | null = null;
  reviews: PublicReview[] = [];
  hasLoaded = false;
  isLoading = false;
  readonly pull = new PullState();
  error: string | null = null;
  // Only the newest load may write its result.
  private loadSeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq'>(this, { loadSeq: false });
  }

  get isEmpty(): boolean {
    return this.hasLoaded && this.reviews.length === 0;
  }

  // More reviews exist than the list holds.
  get isTruncated(): boolean {
    return this.rating !== null && this.rating.count > this.reviews.length;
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
      if (!provider.reviews.every(isWellFormedReview)) {
        throw new Error('GET /providers/:id returned a malformed review rating or date');
      }
      runInAction(() => {
        this.rating = provider.rating;
        this.reviews = provider.reviews;
        this.hasLoaded = true;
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

  reset(): void {
    this.loadSeq++;
    this.rating = null;
    this.reviews = [];
    this.hasLoaded = false;
    this.isLoading = false;
    this.error = null;
  }
}

export const myReviewsStore = new MyReviewsStore();
authStore.onSignOut(() => myReviewsStore.reset());
