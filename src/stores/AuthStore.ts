import { makeAutoObservable, runInAction } from 'mobx';

import { apiRequest, ApiError } from '@/lib/apiClient';
import { clearToken, setToken } from '@/lib/secureStorage';

import type { UserRole } from './OnboardingStore';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

interface AuthResponse {
  token: string;
  user: AuthUser;
}

export class AuthStore {
  user: AuthUser | null = null;
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  get isAuthenticated(): boolean {
    return this.user !== null;
  }

  async signup(email: string, password: string, role: UserRole): Promise<void> {
    this.isLoading = true;
    this.error = null;

    try {
      const response = await apiRequest<AuthResponse>('/auth/signup', {
        method: 'POST',
        body: { email, password, role },
      });
      await setToken(response.token);
      runInAction(() => {
        this.user = response.user;
      });
    } catch (err) {
      runInAction(() => {
        this.error = err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
      });
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }

  async login(email: string, password: string): Promise<void> {
    this.isLoading = true;
    this.error = null;

    try {
      const response = await apiRequest<AuthResponse>('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      await setToken(response.token);
      runInAction(() => {
        this.user = response.user;
      });
    } catch (err) {
      runInAction(() => {
        this.error = err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
      });
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }

  async logout(): Promise<void> {
    try {
      await clearToken();
    } catch {
      runInAction(() => {
        this.error = 'Could not fully sign out on this device. Your session data may persist locally.';
      });
    }
    runInAction(() => {
      this.user = null;
    });
  }
}

export const authStore = new AuthStore();
