import { makeAutoObservable, runInAction } from 'mobx';

import { listProviders, type ProviderSearchResult } from '@/api/providers';
import { PullState } from '@/helpers/PullState';
import { ApiError, toUserMessage, VALIDATION_FAILED_CODE } from '@/lib/apiClient';
import { isWallClock } from '@/lib/dateTime';
import { PROVIDER_SORT, type ProviderSort } from '@/lib/enums';
import { isPrice } from '@/lib/price';
import { authStore } from '@/stores/auth/AuthStore';

// Checked when the response arrives, so a price or time the formatters would
// refuse becomes this store's error instead of a throw while rendering.
function isWellFormed({ baseRate, earliestSlot }: ProviderSearchResult): boolean {
  return (
    (baseRate === null || isPrice(baseRate)) && (earliestSlot === null || isWallClock(earliestSlot))
  );
}

function errorMessage(err: unknown, area: string | null): string {
  // The trade and sort come from the server's own lists, so a rejected
  // search with a district is that district: the stored one has gone stale.
  if (
    area !== null &&
    err instanceof ApiError &&
    err.status === 400 &&
    err.code === VALIDATION_FAILED_CODE
  ) {
    return `We couldn't search in ${area}. Choose your district again on Home.`;
  }
  return toUserMessage(err);
}

// The customer's provider search: one trade, in their district or in all of
// them, in the order they chose. User-scoped, so it is cleared on sign-out.
export class ProviderSearchStore {
  providers: ProviderSearchResult[] = [];
  categoryId: number | null = null;
  area: string | null = null;
  // The job length availability is judged for; null is the server's default.
  durationMinutes: number | null = null;
  sort: ProviderSort = PROVIDER_SORT.RATING;
  isLoading = false;
  readonly pull = new PullState();
  hasLoaded = false;
  error: string | null = null;
  // Only the newest load may write its result.
  private loadSeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq'>(this, { loadSeq: false });
  }

  // Loaded and nobody matched.
  get isEmpty(): boolean {
    return this.hasLoaded && this.providers.length === 0;
  }

  get resultCount(): number {
    return this.providers.length;
  }

  // Runs on every focus. A different trade, district or length starts from an
  // empty list, so the previous search's results never show under the new one.
  search(
    categoryId: number,
    area: string | null,
    durationMinutes: number | null = null,
  ): Promise<void> {
    if (
      categoryId !== this.categoryId ||
      area !== this.area ||
      durationMinutes !== this.durationMinutes
    ) {
      this.categoryId = categoryId;
      this.area = area;
      this.durationMinutes = durationMinutes;
      this.clearResults();
    }
    return this.load();
  }

  setSort(sort: ProviderSort): Promise<void> {
    if (sort === this.sort) return Promise.resolve();
    this.sort = sort;
    this.clearResults();
    return this.load();
  }

  refresh(): Promise<void> {
    return this.load();
  }

  reset(): void {
    this.loadSeq++;
    this.categoryId = null;
    this.area = null;
    this.durationMinutes = null;
    this.sort = PROVIDER_SORT.RATING;
    this.clearResults();
    this.isLoading = false;
    this.error = null;
  }

  private clearResults(): void {
    this.providers = [];
    this.hasLoaded = false;
  }

  private async load(): Promise<void> {
    const { categoryId, area, durationMinutes, sort } = this;
    if (categoryId === null) return;
    const seq = ++this.loadSeq;
    this.isLoading = true;
    this.error = null;
    try {
      const { providers } = await listProviders({
        categoryId,
        area: area ?? undefined,
        durationMinutes: durationMinutes ?? undefined,
        sort,
      });
      if (seq !== this.loadSeq) return;
      if (!providers.every(isWellFormed)) {
        throw new Error('GET /providers returned a malformed price or time');
      }
      runInAction(() => {
        this.providers = providers;
        this.hasLoaded = true;
      });
    } catch (err) {
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        this.error = errorMessage(err, area);
      });
    } finally {
      if (seq === this.loadSeq) {
        runInAction(() => {
          this.isLoading = false;
        });
      }
    }
  }
}

export const providerSearchStore = new ProviderSearchStore();
authStore.onSignOut(() => providerSearchStore.reset());
