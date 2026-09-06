import { makeAutoObservable } from 'mobx';

export type UserRole = 'customer' | 'provider';

export class OnboardingStore {
  role: UserRole | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  selectRole(role: UserRole): void {
    this.role = role;
  }
}

export const onboardingStore = new OnboardingStore();
