import { useCallback, useEffect, useState } from 'react';

import { getErrorMessage } from '@/services/api/client';

import type { ProductDetails } from '../products.types';
import { productService } from '../services/productService';

// Loads one product for the details screen.
export function useProduct(productId: number) {
  const [product, setProduct] = useState<ProductDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!Number.isInteger(productId) || productId <= 0) {
      setError('This product link is not valid.');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      setProduct(await productService.getById(productId));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { product, isLoading, error, reload: load };
}
