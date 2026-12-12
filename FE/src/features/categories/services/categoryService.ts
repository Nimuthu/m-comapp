import { apiRequest } from '@/services/api/client';

import type { Category } from '../categories.types';

export const categoryService = {
  async getAll(): Promise<Category[]> {
    const res = await apiRequest<{ categories?: Category[] }>('/data/categories');
    return res?.categories ?? [];
  },
};
