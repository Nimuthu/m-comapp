import { useEffect, useState } from 'react';

import { getErrorMessage } from '@/services/api/client';

import type { CheckoutSummary } from '../checkout.types';
import { checkoutService } from '../services/checkoutService';

// Asks the server for the delivery fee and total whenever the delivery city changes.
// cartVersion changes when the cart does, so the prices follow quantity changes too.
export function useCheckoutSummary(cityId: number | null, cartVersion: string) {
  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isCurrent = true; // ignore answers for a city the user has already changed
    async function load() {
      setIsLoading(true);
      setError('');
      try {
        const result = await checkoutService.getSummary(cityId);
        if (isCurrent) setSummary(result);
      } catch (err) {
        if (isCurrent) setError(getErrorMessage(err));
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    }
    void load();
    return () => {
      isCurrent = false;
    };
  }, [cityId, cartVersion]);

  return { summary, isLoading, error };
}
