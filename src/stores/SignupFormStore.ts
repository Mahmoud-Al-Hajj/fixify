import { makeAutoObservable } from 'mobx';

import { authStore, type RegisterInput } from './AuthStore';

// Limits mirror the server's register schema, so a request that passes here
// isn't rejected there.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{6,30}$/;
const MAX_FULL_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 255;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;

type Field = 'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword';

function untouched(): Record<Field, boolean> {
  return { fullName: false, email: false, phone: false, password: false, confirmPassword: false };
}

export class SignupFormStore {
  fullName = '';
  email = '';
  phone = '';
  password = '';
  confirmPassword = '';
  touched = untouched();

  constructor() {
    makeAutoObservable(this);
  }

  setFullName(value: string): void {
    this.fullName = value;
  }

  setEmail(value: string): void {
    this.email = value;
  }

  setPhone(value: string): void {
    this.phone = value;
  }

  setPassword(value: string): void {
    this.password = value;
  }

  setConfirmPassword(value: string): void {
    this.confirmPassword = value;
  }

  touchAll(): void {
    this.touched = { fullName: true, email: true, phone: true, password: true, confirmPassword: true };
  }

  reset(): void {
    this.fullName = '';
    this.email = '';
    this.phone = '';
    this.password = '';
    this.confirmPassword = '';
    this.touched = untouched();
  }

  // Every field's problem regardless of whether it has been touched; the
  // *Error getters below only reveal it once it has.
  get problems(): Record<Field, string | undefined> {
    const fullName = this.fullName.trim();
    const email = this.email.trim();
    const phone = this.phone.trim();
    return {
      fullName: !fullName
        ? 'Full name is required'
        : fullName.length > MAX_FULL_NAME_LENGTH
          ? `Full name must be ${MAX_FULL_NAME_LENGTH} characters or fewer`
          : undefined,
      email: !email
        ? 'Email is required'
        : email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)
          ? 'Enter a valid email address'
          : undefined,
      phone: !phone
        ? 'Phone number is required'
        : !PHONE_PATTERN.test(phone)
          ? 'Enter a valid phone number'
          : undefined,
      password: !this.password
        ? 'Password is required'
        : this.password.length < MIN_PASSWORD_LENGTH
          ? `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
          : this.password.length > MAX_PASSWORD_LENGTH
            ? `Password must be ${MAX_PASSWORD_LENGTH} characters or fewer`
            : undefined,
      confirmPassword: !this.confirmPassword
        ? 'Please confirm your password'
        : this.confirmPassword !== this.password
          ? 'Passwords do not match'
          : undefined,
    };
  }

  get fullNameError(): string | undefined {
    return this.touched.fullName ? this.problems.fullName : undefined;
  }

  get emailError(): string | undefined {
    return this.touched.email ? this.problems.email : undefined;
  }

  get phoneError(): string | undefined {
    return this.touched.phone ? this.problems.phone : undefined;
  }

  get passwordError(): string | undefined {
    return this.touched.password ? this.problems.password : undefined;
  }

  get confirmPasswordError(): string | undefined {
    return this.touched.confirmPassword ? this.problems.confirmPassword : undefined;
  }

  get isValid(): boolean {
    return Object.values(this.problems).every((problem) => problem === undefined);
  }

  get registerInput(): RegisterInput {
    return {
      fullName: this.fullName.trim(),
      email: this.email.trim(),
      phone: this.phone.trim(),
      password: this.password,
    };
  }

  async submit(): Promise<void> {
    this.touchAll();
    if (!this.isValid) return;

    await authStore.register(this.registerInput);
    if (authStore.isAuthenticated) {
      this.reset();
    }
  }
}

export const signupFormStore = new SignupFormStore();
