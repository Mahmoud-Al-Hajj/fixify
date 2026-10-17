import { makeAutoObservable, runInAction } from 'mobx';

import {
  ApiError,
  apiRequest,
  setUnauthorizedHandler,
  SESSION_EXPIRED_MESSAGE,
  toUserMessage,
} from '@/lib/apiClient';
import { clearToken, getToken, setToken } from '@/lib/secureStorage';

// Mirrors the server's PublicUser. A provider is a user with a provider
// profile, so the role is the isProvider flag, not a separate field.
export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  isProvider: boolean;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  becomeProvider?: { categoryIds: number[] };
}

interface AuthResponse {
  token: string;
  user: User;
}

interface CurrentUserResponse {
  user: User;
}

function isUnauthorized(err: unknown): boolean {
  return err instanceof ApiError && err.status === 401;
}

export class AuthStore {
  user: User | null = null;
  // True until the stored session has been checked against the server at
  // startup; the native splash stays up until then.
  isRestoring = true;
  restoreError: string | null = null;
  isLoading = false;
  isRefreshing = false;
  // Failure of the last register, login or refresh, shown on that screen.
  error: string | null = null;
  // Why the user was signed out, shown on the auth entry screen.
  signedOutNotice: string | null = null;

  constructor() {
    makeAutoObservable(this);
    setUnauthorizedHandler(() => this.handleUnauthorized());
    this.restore();
  }

  get isAuthenticated(): boolean {
    return this.user !== null;
  }

  get isProvider(): boolean {
    return this.user?.isProvider === true;
  }

  get isCustomer(): boolean {
    return this.user !== null && !this.user.isProvider;
  }

  // Signed out for certain — not merely unable to reach the server.
  get isSignedOut(): boolean {
    return this.user === null && this.restoreError === null;
  }

  async restore(): Promise<void> {
    try {
      const token = await getToken();
      const user = token ? (await apiRequest<CurrentUserResponse>('/users/me')).user : null;
      runInAction(() => {
        this.user = user;
        this.restoreError = null;
      });
    } catch (err) {
      // A 401 has already signed out through handleUnauthorized. Anything
      // else (server unreachable) keeps the token: the session may be fine.
      runInAction(() => {
        this.restoreError = isUnauthorized(err) ? null : toUserMessage(err);
      });
    } finally {
      runInAction(() => {
        this.isRestoring = false;
      });
    }
  }

  // restoreError stays set until the retry settles, so the session-error
  // screen doesn't hand over to the auth screens mid-retry.
  retryRestore(): void {
    this.isRestoring = true;
    this.restore();
  }

  async refreshUser(): Promise<void> {
    this.isRefreshing = true;
    this.error = null;
    try {
      const { user } = await apiRequest<CurrentUserResponse>('/users/me');
      runInAction(() => {
        this.user = user;
      });
    } catch (err) {
      // On a 401 the user is already signed out with a notice.
      if (!isUnauthorized(err)) {
        runInAction(() => {
          this.error = toUserMessage(err);
        });
      }
    } finally {
      runInAction(() => {
        this.isRefreshing = false;
      });
    }
  }

  async register(input: RegisterInput): Promise<void> {
    await this.authenticate('/auth/register', input);
  }

  async login(email: string, password: string): Promise<void> {
    await this.authenticate('/auth/login', { email, password });
  }

  async logout(): Promise<void> {
    await this.clearSession(null);
  }

  private handleUnauthorized(): void {
    this.clearSession(SESSION_EXPIRED_MESSAGE);
  }

  private async authenticate(path: string, body: object): Promise<void> {
    this.isLoading = true;
    this.error = null;
    this.signedOutNotice = null;
    try {
      const { token, user } = await apiRequest<AuthResponse>(path, {
        method: 'POST',
        body,
        authenticated: false,
      });
      await setToken(token);
      runInAction(() => {
        this.user = user;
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

  private async clearSession(notice: string | null): Promise<void> {
    this.user = null;
    this.error = null;
    this.signedOutNotice = notice;
    try {
      await clearToken();
    } catch {
      runInAction(() => {
        this.signedOutNotice =
          'Could not fully sign out on this device. Your session data may persist locally.';
      });
    }
  }
}

export const authStore = new AuthStore();
