// Field rules shared by more than one form. Limits mirror the server's
// schemas, so a value that passes here isn't rejected there.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 255;

export function emailProblem(value: string): string | undefined {
  const email = value.trim();
  if (!email) return 'Email is required';
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    return 'Enter a valid email address';
  }
  return undefined;
}
