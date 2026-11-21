import { makeAutoObservable, runInAction } from 'mobx';

import * as authApi from '@/api/auth';
import type { AuthResponse, LoginBody, RegisterBody } from '@/api/auth';
import { getCurrentUser, type User } from '@/api/users';
import {
  ApiError,
  setUnauthorizedHandler,
  SESSION_EXPIRED_MESSAGE,
  toUserMessage,
} from '@/lib/apiClient';
import { clearToken, getToken, setToken } from '@/lib/secureStorage';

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
  // Resets of the user-scoped stores, run on every sign-out (logout or 401).
  private signOutListeners: (() => void)[] = [];
  // Only the newest refresh may write the user; a save outdates them all.
  private refreshSeq = 0;

  constructor() {
    makeAutoObservable<this, 'signOutListeners' | 'refreshSeq'>(this, {
      signOutListeners: false,
      refreshSeq: false,
    });
    setUnauthorizedHandler(() => this.handleUnauthorized());
    void this.restore();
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
      const user = token ? (await getCurrentUser()).user : null;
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
    void this.restore();
  }

  // The user the server stored after a save. A refresh already in flight was
  // sent before the save, so its answer is dropped.
  setUser(user: User): void {
    this.refreshSeq++;
    this.user = user;
  }

  async refreshUser(): Promise<void> {
    const seq = ++this.refreshSeq;
    this.isRefreshing = true;
    this.error = null;
    try {
      const { user } = await getCurrentUser();
      if (seq !== this.refreshSeq) return;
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

  async register(body: RegisterBody): Promise<void> {
    await this.authenticate(() => authApi.register(body));
  }

  async login(body: LoginBody): Promise<void> {
    await this.authenticate(() => authApi.login(body));
  }

  async logout(): Promise<void> {
    await this.clearSession(null);
  }

  private handleUnauthorized(): void {
    // Nobody is signed in, so there's no session to expire. The startup check
    // still goes through: user is null while it runs, and a rejected stored
    // token must be cleared with the notice.
    if (this.user === null && !this.isRestoring) return;
    void this.clearSession(SESSION_EXPIRED_MESSAGE);
  }

  private async authenticate(call: () => Promise<AuthResponse>): Promise<void> {
    this.isLoading = true;
    this.error = null;
    this.signedOutNotice = null;
    try {
      const { token, user } = await call();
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

  // Each store holding user data registers its reset here, so nothing from
  // one account is shown to the next one signed in on this device.
  onSignOut(listener: () => void): void {
    this.signOutListeners.push(listener);
  }

  // Auth screens share `error`; each clears it on focus so one screen's
  // failure isn't shown on the next.
  clearError(): void {
    this.error = null;
  }

  private async clearSession(notice: string | null): Promise<void> {
    this.user = null;
    this.error = null;
    this.signedOutNotice = notice;
    this.signOutListeners.forEach((listener) => listener());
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
