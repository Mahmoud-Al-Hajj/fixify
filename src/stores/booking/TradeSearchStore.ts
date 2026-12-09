import { makeAutoObservable } from 'mobx';

import type { Category } from '@/api/categories';
import { matchTrades } from '@/lib/tradeSearch';
import { authStore } from '@/stores/auth/AuthStore';
import { categoriesStore } from '@/stores/app/CategoriesStore';

// Where the trades come from: the loaded list, which the search screen loads.
export interface TradeSource {
  readonly categories: readonly Category[];
}

// What the customer typed in Home's trade search, and the trades that fit it.
export class TradeSearchStore {
  query = '';

  constructor(private readonly source: TradeSource) {
    makeAutoObservable<this, 'source'>(this, { source: false });
  }

  get hasQuery(): boolean {
    return this.query.trim() !== '';
  }

  get results(): Category[] {
    return matchTrades(this.source.categories, this.query);
  }

  setQuery(text: string): void {
    this.query = text;
  }

  clear(): void {
    this.query = '';
  }
}

export const tradeSearchStore = new TradeSearchStore(categoriesStore);
authStore.onSignOut(() => tradeSearchStore.clear());
