import { makeAutoObservable, runInAction } from 'mobx';

import { loadFonts } from '@/lib/fonts';

// Whether the app's fonts are ready. Nothing renders until they have settled:
// text drawn before its font loads keeps Android's fallback. A failed load
// settles too, and the app runs in the system font: the fonts are bundled
// assets, so a failure is not something the user can act on (CLAUDE.md,
// Production standard). Not user-scoped: fonts outlive sign-out.
export class FontStore {
  isSettled = false;
  didFail = false;

  constructor() {
    makeAutoObservable(this);
  }

  async load(): Promise<void> {
    try {
      await loadFonts();
    } catch {
      runInAction(() => {
        this.didFail = true;
      });
    }
    runInAction(() => {
      this.isSettled = true;
    });
  }
}

export const fontStore = new FontStore();
