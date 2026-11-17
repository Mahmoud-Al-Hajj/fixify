import { makeAutoObservable, runInAction } from 'mobx';

import { listCategories, type Category } from '@/api/categories';
import { toUserMessage } from '@/lib/apiClient';
import { listLoadState, type LoadState } from '@/lib/loadState';

export class CategoriesStore {
  categories: Category[] = [];
  isLoading = false;
  hasLoaded = false;
  error: string | null = null;
  // Only the newest load may write its result.
  private loadSeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq'>(this, { loadSeq: false });
  }

  // Loaded and still nothing to choose from.
  get isEmpty(): boolean {
    return this.hasLoaded && this.categories.length === 0;
  }

  get loadState(): LoadState {
    return listLoadState(this);
  }

  find(id: number): Category | undefined {
    return this.categories.find((category) => category.id === id);
  }

  async load(): Promise<void> {
    const seq = ++this.loadSeq;
    this.isLoading = true;
    this.error = null;
    try {
      const { categories } = await listCategories();
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        this.categories = categories;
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
}

export const categoriesStore = new CategoriesStore();
