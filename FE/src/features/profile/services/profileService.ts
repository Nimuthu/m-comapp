import { apiRequest } from '@/services/api/client';
import type { ApiResponse } from '@/types/api';

import type { PasswordInput, ProfileInput, ProfileResponse } from '../profile.types';

// Account settings (BE/docs/backend-api.md, "Profile API"). The address book is in features/addresses.
export const profileService = {
  updateProfile(input: ProfileInput) {
    return apiRequest<ProfileResponse>('/profiles/update-profile', { method: 'PUT', body: input });
  },

  // Signs out every other device on success; this one stays signed in.
  changePassword(input: PasswordInput) {
    return apiRequest<ApiResponse>('/profiles/update-password', { method: 'PUT', body: input });
  },
};
