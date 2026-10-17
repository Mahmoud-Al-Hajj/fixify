import { makeAutoObservable } from "mobx";

import type { RegisterBody } from "@/api/auth";
import { emailProblem } from "@/lib/validation";

import { authStore } from "./AuthStore";
import { onboardingStore, type UserRole } from "./OnboardingStore";

// Limits mirror the server's register schema, so a request that passes here
// isn't rejected there.
const PHONE_PATTERN = /^[0-9+\-\s()]{6,30}$/;
const MAX_FULL_NAME_LENGTH = 120;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;

type Field = "fullName" | "email" | "phone" | "password" | "confirmPassword";

function untouched(): Record<Field, boolean> {
  return {
    fullName: false,
    email: false,
    phone: false,
    password: false,
    confirmPassword: false,
  };
}

export class SignupFormStore {
  fullName = "";
  email = "";
  phone = "";
  password = "";
  confirmPassword = "";
  touched = untouched();
  selectedCategoryIds: number[] = [];
  tradesTouched = false;
  // Set when the details hand over to the trades step, so coming back from
  // it keeps the passwords the trades step still needs.
  private returningFromTrades = false;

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

  // The signup intent from onboarding; a missing one reads as customer, and
  // the screen always shows it with a way to switch.
  get accountType(): UserRole {
    return onboardingStore.role ?? "customer";
  }

  get needsTradesStep(): boolean {
    return this.accountType === "provider";
  }

  switchAccountType(): void {
    onboardingStore.selectRole(
      this.accountType === "customer" ? "provider" : "customer",
    );
  }

  isCategorySelected(id: number): boolean {
    return this.selectedCategoryIds.includes(id);
  }

  toggleCategory(id: number): void {
    this.selectedCategoryIds = this.isCategorySelected(id)
      ? this.selectedCategoryIds.filter((selected) => selected !== id)
      : [...this.selectedCategoryIds, id];
  }

  touchAll(): void {
    this.touched = {
      fullName: true,
      email: true,
      phone: true,
      password: true,
      confirmPassword: true,
    };
  }

  reset(): void {
    this.fullName = "";
    this.email = "";
    this.phone = "";
    this.password = "";
    this.confirmPassword = "";
    this.touched = untouched();
    this.selectedCategoryIds = [];
    this.tradesTouched = false;
    this.returningFromTrades = false;
  }

  // Called when the screen comes into focus, so a password from a failed
  // attempt isn't left filled in for whoever opens the screen next. Coming
  // back from the trades step is the one return that keeps them.
  clearPasswords(): void {
    if (this.returningFromTrades) {
      this.returningFromTrades = false;
      return;
    }
    this.password = "";
    this.confirmPassword = "";
    this.touched.password = false;
    this.touched.confirmPassword = false;
  }

  // Every field's problem regardless of whether it has been touched; the
  // *Error getters below only reveal it once it has.
  get problems(): Record<Field, string | undefined> {
    const fullName = this.fullName.trim();
    const phone = this.phone.trim();
    return {
      fullName: !fullName
        ? "Full name is required"
        : fullName.length > MAX_FULL_NAME_LENGTH
          ? `Full name must be ${MAX_FULL_NAME_LENGTH} characters or fewer`
          : undefined,
      email: emailProblem(this.email),
      phone: !phone
        ? "Phone number is required"
        : !PHONE_PATTERN.test(phone)
          ? "Enter a valid phone number"
          : undefined,
      password: !this.password
        ? "Password is required"
        : this.password.length < MIN_PASSWORD_LENGTH
          ? `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
          : this.password.length > MAX_PASSWORD_LENGTH
            ? `Password must be ${MAX_PASSWORD_LENGTH} characters or fewer`
            : undefined,
      confirmPassword: !this.confirmPassword
        ? "Please confirm your password"
        : this.confirmPassword !== this.password
          ? "Passwords do not match"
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
    return this.touched.confirmPassword
      ? this.problems.confirmPassword
      : undefined;
  }

  get isValid(): boolean {
    return Object.values(this.problems).every(
      (problem) => problem === undefined,
    );
  }

  get categoryError(): string | undefined {
    return this.tradesTouched && this.selectedCategoryIds.length === 0
      ? "Choose at least one trade"
      : undefined;
  }

  private get details(): RegisterBody {
    return {
      fullName: this.fullName.trim(),
      email: this.email.trim(),
      phone: this.phone.trim(),
      password: this.password,
    };
  }

  // Returns true when the details are valid and the trades step comes next;
  // a customer is registered right here.
  async submitDetails(): Promise<boolean> {
    this.touchAll();
    if (!this.isValid) return false;
    if (this.needsTradesStep) {
      this.returningFromTrades = true;
      return true;
    }

    await this.register(this.details);
    return false;
  }

  async submitTrades(): Promise<void> {
    this.tradesTouched = true;
    if (this.selectedCategoryIds.length === 0) return;

    await this.register({
      ...this.details,
      becomeProvider: { categoryIds: this.selectedCategoryIds },
    });
  }

  private async register(body: RegisterBody): Promise<void> {
    await authStore.register(body);
    if (authStore.isAuthenticated) {
      this.reset();
    }
  }
}

export const signupFormStore = new SignupFormStore();
