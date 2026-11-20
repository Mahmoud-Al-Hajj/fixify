import { makeAutoObservable, runInAction } from 'mobx';

import { listDistricts } from '@/api/districts';
import { toUserMessage } from '@/lib/apiClient';
import { listLoadState, type LoadState } from '@/lib/loadState';
import { getItem, removeItem, setItem } from '@/lib/storage';
import { authStore } from '@/stores/AuthStore';

const SELECTED_KEY = 'customer.district';

// The customer's district: the fixed list from the server, and the one they
// chose, kept on the device. The choice is user data, so it is cleared on
// sign-out; the list is public and stays, and providers pick their own district
// from it (saved on their profile, never in selected).
export class DistrictStore {
  districts: string[] = [];
  isLoading = false;
  hasLoaded = false;
  error: string | null = null;
  selected: string | null = null;
  isHydrated = false;
  // Only the newest load may write its result.
  private loadSeq = 0;
  // Bumped by select and reset, so a stored value read before either is
  // never applied over it.
  private selectionSeq = 0;

  constructor() {
    makeAutoObservable<this, 'loadSeq' | 'selectionSeq'>(this, {
      loadSeq: false,
      selectionSeq: false,
    });
    void this.hydrate();
  }

  // Loaded and still nothing to choose from.
  get isEmpty(): boolean {
    return this.hasLoaded && this.districts.length === 0;
  }

  get loadState(): LoadState {
    return listLoadState(this);
  }

  async hydrate(): Promise<void> {
    const seq = this.selectionSeq;
    try {
      const stored = await getItem(SELECTED_KEY);
      runInAction(() => {
        if (seq === this.selectionSeq) this.selected = stored;
        this.isHydrated = true;
      });
    } catch {
      // Storage unreadable: start with no district; the customer picks one
      // again. Nothing is lost that the server holds.
      runInAction(() => {
        this.isHydrated = true;
      });
    }
  }

  async load(): Promise<void> {
    const seq = ++this.loadSeq;
    this.isLoading = true;
    this.error = null;
    try {
      const { districts } = await listDistricts();
      if (seq !== this.loadSeq) return;
      runInAction(() => {
        this.districts = districts;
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

  select(district: string): void {
    this.selectionSeq++;
    this.selected = district;
    setItem(SELECTED_KEY, district).catch(() => {
      // The choice above is right for this session; a failed write only
      // means the customer may pick again next launch.
    });
  }

  reset(): void {
    this.selectionSeq++;
    this.selected = null;
    removeItem(SELECTED_KEY).catch(() => {
      // Cleared in memory; a value left in storage is cleared again by the
      // next sign-out, and only ever pre-selects a district.
    });
  }
}

export const districtStore = new DistrictStore();
authStore.onSignOut(() => districtStore.reset());
