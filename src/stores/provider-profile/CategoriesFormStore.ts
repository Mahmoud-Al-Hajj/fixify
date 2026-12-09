import { makeAutoObservable, runInAction } from 'mobx';

import type { Category } from '@/api/categories';
import { replaceOwnCategories } from '@/api/providers';
import { LeavingSubmit } from '@/helpers/LeavingSubmit';
import { toUserMessage } from '@/lib/apiClient';
import { ratePriceProblem } from '@/lib/price';
import { authStore } from '@/stores/auth/AuthStore';
import { availabilityStore } from '@/stores/provider-profile/AvailabilityStore';
import { categoriesStore } from '@/stores/app/CategoriesStore';

export const NO_TRADE_MESSAGE = 'Choose at least one trade';

// The provider's trades and a callout rate for each, sent as the whole set
// with PUT /providers/me/categories. Opened from the profile AvailabilityStore
// last read; the trades to choose from are CategoriesStore's. Problems show
// from the first Save. User-scoped, so it is cleared on sign-out.
export class CategoriesFormStore {
  selectedIds: number[] = [];
  // As typed, by category id. An unticked trade keeps its text, so ticking it
  // again brings the rate back; only ticked trades are sent.
  rates: Record<number, string> = {};
  showErrors = false;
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

  // The ticked trades, in the catalogue's order.
  get selectedCategories(): Category[] {
    return categoriesStore.categories.filter(({ id }) => this.isSelected(id));
  }

  get selectionError(): string | null {
    return this.showErrors ? this.selectionProblem : null;
  }

  // By category id; empty until the first Save.
  get rateErrors(): Record<number, string> {
    return this.showErrors ? this.rateProblems : {};
  }

  private get selectionProblem(): string | null {
    return this.selectedIds.length === 0 ? NO_TRADE_MESSAGE : null;
  }

  private get rateProblems(): Record<number, string> {
    const problems: Record<number, string> = {};
    for (const id of this.selectedIds) {
      const problem = ratePriceProblem(this.rateOf(id));
      if (problem !== undefined) problems[id] = problem;
    }
    return problems;
  }

  open(): void {
    const categories = availabilityStore.profile?.categories ?? [];
    this.selectedIds = categories.map(({ id }) => id);
    this.rates = Object.fromEntries(categories.map(({ id, baseRate }) => [id, baseRate ?? '']));
    this.showErrors = false;
    this.saving.open();
    this.error = null;
  }

  isSelected(id: number): boolean {
    return this.selectedIds.includes(id);
  }

  rateOf(id: number): string {
    return this.rates[id] ?? '';
  }

  toggle(id: number): void {
    this.selectedIds = this.isSelected(id)
      ? this.selectedIds.filter((selected) => selected !== id)
      : [...this.selectedIds, id];
  }

  setRate(id: number, text: string): void {
    this.rates[id] = text;
  }

  // Sent once, never retried; true once the server stored the set. A stored
  // save stays submitting (LeavingSubmit).
  async submit(): Promise<boolean> {
    if (this.isSubmitting) return false;
    this.showErrors = true;
    if (this.selectionProblem !== null || Object.keys(this.rateProblems).length > 0) return false;
    const seq = ++this.submitSeq;
    this.saving.begin();
    this.error = null;
    const categories = this.selectedIds.map((categoryId) => {
      const rate = this.rateOf(categoryId).trim();
      return { categoryId, baseRate: rate === '' ? null : rate };
    });
    try {
      const response = await replaceOwnCategories({ categories });
      this.saving.succeeded();
      if (seq !== this.submitSeq) return false;
      availabilityStore.setCategories(response.categories);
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
    this.saving.reset();
    this.selectedIds = [];
    this.rates = {};
    this.showErrors = false;
    this.error = null;
  }
}

export const categoriesFormStore = new CategoriesFormStore();
authStore.onSignOut(() => categoriesFormStore.reset());
