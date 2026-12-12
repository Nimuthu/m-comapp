import type { User } from '@/features/auth/auth.types';
import type { ApiResponse } from '@/types/api';

export type ProfileInput = {
  firstName: string;
  lastName: string;
  mobile: string;
};

export type PasswordInput = {
  password: string; // the current password
  newPassword: string;
  confirmPassword: string;
};

export type ProfileResponse = ApiResponse & {
  user: User;
};
