import { apiRequest } from '@/services/api/client';
import type { ApiResponse } from '@/types/api';

import type {
  CurrentUserResponse,
  LoginInput,
  LoginResponse,
  RegisterInput,
  ResetPasswordInput,
} from '../auth.types';

// Calls to the account endpoints of the Hercey API (BE/docs/backend-api.md, "User API").
// Each call throws ApiError when the server rejects the request.
export const authService = {
  register(input: RegisterInput) {
    return apiRequest<ApiResponse>('/users', { method: 'POST', body: input });
  },

  verifyAccount(email: string, verificationCode: string) {
    return apiRequest<ApiResponse>('/users/verify_account', {
      method: 'POST',
      body: { email, verificationCode },
    });
  },

  resendVerificationCode(email: string) {
    return apiRequest<ApiResponse>('/users/resend-verification', { method: 'POST', body: { email } });
  },

  login(input: LoginInput) {
    return apiRequest<LoginResponse>('/users/login', { method: 'POST', body: input });
  },

  logout() {
    return apiRequest<ApiResponse>('/users/logout', { method: 'POST' });
  },

  getCurrentUser() {
    return apiRequest<CurrentUserResponse>('/users/me');
  },

  forgotPassword(email: string) {
    return apiRequest<ApiResponse>('/users/forgot-password', { method: 'POST', body: { email } });
  },

  verifyResetCode(email: string, verificationCode: string) {
    return apiRequest<ApiResponse>('/users/verify-reset-code', {
      method: 'POST',
      body: { email, verificationCode },
    });
  },

  resetPassword(input: ResetPasswordInput) {
    return apiRequest<ApiResponse>('/users/reset-password', { method: 'POST', body: input });
  },
};
