import { makeAutoObservable, reaction, runInAction } from 'mobx';

import { listDistricts } from '@/api/districts';
import { toUserMessage } from '@/lib/apiClient';
import { listLoadState, type LoadState } from '@/lib/loadState';
import { getItem, removeItem, setItem } from '@/lib/storage';
import { authStore } from '@/stores/auth/AuthStore';

// One per account, so each customer signed in on this phone gets their own
// district back. Before DS1 one key held whoever chose last.
const LEGACY_KEY = 'customer.district';

export function selectedKey(userId: string): string {
  return `${LEGACY_KEY}:${userId}`;
}

// The customer's district: the fixed list from the server, and the one they
// chose, kept on the phone per account (the server has no place for it). Read
// again on every sign-in; sign-out clears it from memory only, so it is there
// when the same customer signs back in. The list is public and stays, and
// providers pick their own district from it (saved on their profile, never in
// selected).
export class DistrictStore {
  districts: string[] = [];
  isLoading = false;
  hasLoaded = false;
  error: string | null = null;
  selected: string | null = null;
  isHydrated = false;
  // Whose district `selected` is; null while nobody is signed in.
  private userId: string | null = null;
  // Only the newest load may write its result.
  private loadSeq = 0;
  // Bumped by each sign-in's read, so only the newest one finishes.
  private hydrateSeq = 0;
  // Bumped by select and reset, so a stored value read before either is
  // never applied over it.
  private selectionSeq = 0;

  constructor() {
    makeAutoObservable<this, 'userId' | 'loadSeq' | 'hydrateSeq' | 'selectionSeq'>(this, {
      userId: false,
      loadSeq: false,
      hydrateSeq: false,
      selectionSeq: false,
    });
    removeItem(LEGACY_KEY).catch(() => {
      // Never read again; a value left behind is only stale data.
    });
    reaction(
      () => authStore.user?.id ?? null,
      (userId) => void this.hydrate(userId),
      { fireImmediately: true },
    );
  }

  // Loaded and still nothing to choose from.
  get isEmpty(): boolean {
    return this.hasLoaded && this.districts.length === 0;
  }

  get loadState(): LoadState {
    return listLoadState(this);
  }

  // The signed-in user's stored district, on every sign-in and at launch once
  // the session is restored.
  async hydrate(userId: string | null): Promise<void> {
    const seq = ++this.hydrateSeq;
    const selection = this.selectionSeq;
    this.userId = userId;
    this.selected = null;
    this.isHydrated = false;
    if (userId === null) return;
    let stored: string | null = null;
    try {
      stored = await getItem(selectedKey(userId));
    } catch {
      // Storage unreadable: start with no district; the customer picks one
      // again. Nothing is lost that the server holds.
    }
    runInAction(() => {
      if (seq !== this.hydrateSeq) return;
      if (selection === this.selectionSeq) this.selected = stored;
      this.isHydrated = true;
    });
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
    if (this.userId === null) return;
    setItem(selectedKey(this.userId), district).catch(() => {
      // The choice above is right for this session; a failed write only
      // means the customer may pick again next sign-in.
    });
  }

  // On sign-out: memory only. The stored value is this account's, read again
  // when it signs back in, and never shown to another account.
  reset(): void {
    this.selectionSeq++;
    this.selected = null;
  }
}

export const districtStore = new DistrictStore();
authStore.onSignOut(() => districtStore.reset());
