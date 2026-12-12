import { useCallback, useEffect, useState } from 'react';

import { getErrorMessage } from '@/services/api/client';

import type { City, SavedAddress } from '../checkout.types';
import { checkoutService } from '../services/checkoutService';

// Cities and the user's saved addresses, loaded together when checkout opens.
export function useCheckoutData() {
  const [cities, setCities] = useState<City[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [cityList, addressList] = await Promise.all([
        checkoutService.getCities(),
        checkoutService.getSavedAddresses(),
      ]);
      setCities(cityList);
      // Primary (last used) address first.
      setAddresses([...addressList].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || b.id - a.id));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { cities, addresses, isLoading, error, reload: load };
}
