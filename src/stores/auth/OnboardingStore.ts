import { makeAutoObservable, runInAction } from 'mobx';

import { getItem, setItem } from '@/lib/storage';

export type UserRole = 'customer' | 'provider';

const ROLE_KEY = 'onboarding.role';
const COMPLETED_KEY = 'onboarding.hasCompletedOnboarding';

export class OnboardingStore {
  role: UserRole | null = null;
  hasCompletedOnboarding = false;
  isHydrated = false;

  constructor() {
    makeAutoObservable(this);
    void this.hydrate();
  }

  async hydrate(): Promise<void> {
    try {
      const [storedRole, storedCompleted] = await Promise.all([
        getItem(ROLE_KEY),
        getItem(COMPLETED_KEY),
      ]);
      runInAction(() => {
        this.role = storedRole === 'customer' || storedRole === 'provider' ? storedRole : null;
        this.hasCompletedOnboarding = storedCompleted === 'true';
        this.isHydrated = true;
      });
    } catch {
      // Storage unreadable — fail to the safe default (show onboarding again)
      // rather than leave the app stuck waiting on a promise that never settles.
      runInAction(() => {
        this.role = null;
        this.hasCompletedOnboarding = false;
        this.isHydrated = true;
      });
    }
  }

  selectRole(role: UserRole): void {
    this.role = role;
    setItem(ROLE_KEY, role).catch(() => {
      // In-memory state above is already correct for this session; a failed
      // write just means onboarding may re-prompt next launch. No UI surface
      // exists yet to report a background persistence failure — see note.
    });
  }

  completeOnboarding(): void {
    this.hasCompletedOnboarding = true;
    setItem(COMPLETED_KEY, 'true').catch(() => {
      // Same as above — degrades to "onboarding may show again," not lost.
    });
  }
}

export const onboardingStore = new OnboardingStore();
