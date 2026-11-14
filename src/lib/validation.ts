// Field rules shared by more than one form. Limits mirror the server's
// schemas, so a value that passes here isn't rejected there.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 255;
const PHONE_PATTERN = /^[0-9+\-\s()]{6,30}$/;
const MAX_FULL_NAME_LENGTH = 120;

export function fullNameProblem(value: string): string | undefined {
  const fullName = value.trim();
  if (!fullName) return 'Full name is required';
  if (fullName.length > MAX_FULL_NAME_LENGTH) {
    return `Full name must be ${MAX_FULL_NAME_LENGTH} characters or fewer`;
  }
  return undefined;
}

export function phoneProblem(value: string): string | undefined {
  const phone = value.trim();
  if (!phone) return 'Phone number is required';
  if (!PHONE_PATTERN.test(phone)) return 'Enter a valid phone number';
  return undefined;
}

export function emailProblem(value: string): string | undefined {
  const email = value.trim();
  if (!email) return 'Email is required';
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    return 'Enter a valid email address';
  }
  return undefined;
}
