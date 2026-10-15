import { makeAutoObservable } from 'mobx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

type Field = 'email' | 'password' | 'confirmPassword';

export class SignupFormStore {
  email = '';
  password = '';
  confirmPassword = '';
  touched: Record<Field, boolean> = {
    email: false,
    password: false,
    confirmPassword: false,
  };

  constructor() {
    makeAutoObservable(this);
  }

  setEmail(value: string): void {
    this.email = value;
  }

  setPassword(value: string): void {
    this.password = value;
  }

  setConfirmPassword(value: string): void {
    this.confirmPassword = value;
  }

  touchAll(): void {
    this.touched = { email: true, password: true, confirmPassword: true };
  }

  reset(): void {
    this.email = '';
    this.password = '';
    this.confirmPassword = '';
    this.touched = { email: false, password: false, confirmPassword: false };
  }

  get emailError(): string | undefined {
    if (!this.touched.email) return undefined;
    if (!this.email) return 'Email is required';
    if (!EMAIL_PATTERN.test(this.email)) return 'Enter a valid email address';
    return undefined;
  }

  get passwordError(): string | undefined {
    if (!this.touched.password) return undefined;
    if (!this.password) return 'Password is required';
    if (this.password.length < MIN_PASSWORD_LENGTH) {
      return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
    }
    return undefined;
  }

  get confirmPasswordError(): string | undefined {
    if (!this.touched.confirmPassword) return undefined;
    if (!this.confirmPassword) return 'Please confirm your password';
    if (this.confirmPassword !== this.password) return 'Passwords do not match';
    return undefined;
  }

  get isValid(): boolean {
    return (
      EMAIL_PATTERN.test(this.email) &&
      this.password.length >= MIN_PASSWORD_LENGTH &&
      this.confirmPassword === this.password
    );
  }
}

export const signupFormStore = new SignupFormStore();
