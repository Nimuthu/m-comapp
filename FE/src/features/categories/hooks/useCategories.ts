import { useEffect, useState } from 'react';

import type { Category } from '../categories.types';
import { categoryService } from '../services/categoryService';

// Categories for the filter chips. If they fail to load, only "All" is shown.
export function useCategories(): Category[] {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    let isActive = true;
    categoryService
      .getAll()
      .then((list) => {
        if (isActive) setCategories(list);
      })
      .catch(() => {});
    return () => {
      isActive = false;
    };
  }, []);

  return categories;
}
