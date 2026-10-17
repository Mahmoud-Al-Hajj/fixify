import { makeAutoObservable, runInAction } from 'mobx';

import { listCategories, type Category } from '@/api/categories';
import { toUserMessage } from '@/lib/apiClient';

export class CategoriesStore {
  categories: Category[] = [];
  isLoading = false;
  hasLoaded = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  // Loaded and still nothing to choose from.
  get isEmpty(): boolean {
    return this.hasLoaded && this.categories.length === 0;
  }

  async load(): Promise<void> {
    this.isLoading = true;
    this.error = null;
    try {
      const { categories } = await listCategories();
      runInAction(() => {
        this.categories = categories;
        this.hasLoaded = true;
      });
    } catch (err) {
      runInAction(() => {
        this.error = toUserMessage(err);
      });
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }
}

export const categoriesStore = new CategoriesStore();
