import type { ApiResponse } from '@/types/api';

export type User = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  isSeller: boolean;
};

export type RegisterInput = {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
};

export type LoginInput = {
  email: string;
  password: string;
  rememberMe: boolean;
};

export type ResetPasswordInput = {
  email: string;
  verificationCode: string;
  password: string;
  confirmPassword: string;
};

export type LoginResponse = ApiResponse & {
  token: string;
  expiresAt: string;
  rememberMe: boolean;
  user: User;
};

// Extra field on a failed login: the account exists but the email is not verified yet.
export type LoginErrorData = {
  needsVerification?: boolean;
};

export type CurrentUserResponse = ApiResponse & {
  user: User;
};
