import { makeAutoObservable } from 'mobx';

import { emailProblem } from '@/lib/validation';

import { authStore } from './AuthStore';

type Field = 'email' | 'password';

function untouched(): Record<Field, boolean> {
  return { email: false, password: false };
}

export class LoginFormStore {
  email = '';
  password = '';
  touched = untouched();

  constructor() {
    makeAutoObservable(this);
  }

  setEmail(value: string): void {
    this.email = value;
  }

  setPassword(value: string): void {
    this.password = value;
  }

  reset(): void {
    this.email = '';
    this.password = '';
    this.touched = untouched();
  }

  // Called when the screen comes into focus, so a password from a failed
  // attempt isn't left filled in for whoever opens the screen next.
  clearPassword(): void {
    this.password = '';
    this.touched.password = false;
  }

  // Login only checks presence and shape; the password rules belong to signup.
  get problems(): Record<Field, string | undefined> {
    return {
      email: emailProblem(this.email),
      password: this.password ? undefined : 'Password is required',
    };
  }

  get emailError(): string | undefined {
    return this.touched.email ? this.problems.email : undefined;
  }

  get passwordError(): string | undefined {
    return this.touched.password ? this.problems.password : undefined;
  }

  get isValid(): boolean {
    return Object.values(this.problems).every((problem) => problem === undefined);
  }

  async submit(): Promise<void> {
    this.touched = { email: true, password: true };
    if (!this.isValid) return;

    await authStore.login({ email: this.email.trim(), password: this.password });
    if (authStore.isAuthenticated) {
      this.reset();
    }
  }
}

export const loginFormStore = new LoginFormStore();
