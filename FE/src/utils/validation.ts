// Same rules as the backend (BE .../validation/Validator.java), checked on the phone first
// so the user sees a mistake instantly. The server still checks everything again.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// 07X XXX XXXX: a Sri Lankan mobile number (07 + 0/1/2/4/5/6/7/8 + 7 digits)
const MOBILE = /^07[01245678]\d{7}$/;
// 8-20 characters, no spaces, at least one digit, lower case, upper case and special character
const PASSWORD = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&-+=()])(?=\S+$).{8,20}$/;
const CODE = /^\d{6}$/;
const POSTAL_CODE = /^\d{5}$/; // Sri Lankan postal codes, e.g. 00300
const ADDRESS_LINE_MAX = 45; // size of the address columns in the database

export const PASSWORD_HINT =
  '8-20 characters with an uppercase letter, a lowercase letter, a number and a symbol such as @ # $ %.';

// Each validator returns an error message, or undefined when the value is fine.
export function validateName(value: string, label: string): string | undefined {
  const name = value.trim();
  if (!name) return `${label} is required.`;
  if (name.length > 50) return `${label} must be 50 characters or fewer.`;
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return 'Email is required.';
  if (email.length > 100 || !EMAIL.test(email)) return 'Enter a valid email address.';
  return undefined;
}

export function validateMobile(value: string): string | undefined {
  const mobile = value.trim();
  if (!mobile) return 'Mobile number is required.';
  if (!MOBILE.test(mobile)) return 'Enter a valid mobile number, e.g. 0771234567.';
  return undefined;
}

export function validateNewPassword(value: string): string | undefined {
  if (!value) return 'Password is required.';
  if (!PASSWORD.test(value)) return `Password must be ${PASSWORD_HINT}`;
  return undefined;
}

export function validatePasswordMatch(password: string, confirm: string): string | undefined {
  if (!confirm) return 'Please confirm your password.';
  if (password !== confirm) return 'Passwords do not match.';
  return undefined;
}

export function validateCode(value: string): string | undefined {
  if (!CODE.test(value)) return 'Enter the 6-digit code.';
  return undefined;
}

export function validateAddressLine(value: string, label: string, required: boolean): string | undefined {
  const line = value.trim();
  if (!line) return required ? `${label} is required.` : undefined;
  if (line.length > ADDRESS_LINE_MAX) return `${label} must be ${ADDRESS_LINE_MAX} characters or fewer.`;
  return undefined;
}

export function validatePostalCode(value: string): string | undefined {
  const code = value.trim();
  if (!code) return 'Postal code is required.';
  if (!POSTAL_CODE.test(code)) return 'Enter the 5-digit postal code, e.g. 00300.';
  return undefined;
}

// True when a validation result object has no messages.
export function isValid(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).every((message) => !message);
}
