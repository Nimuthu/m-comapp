import { useCallback, useEffect, useState } from 'react';

import { getErrorMessage } from '@/services/api/client';

import type { City } from '../addresses.types';
import { addressService } from '../services/addressService';

// The cities for the city picker. They never change while the app runs, so they are fetched once.
let cachedCities: City[] | null = null;

export function useCities() {
  const [cities, setCities] = useState<City[]>(cachedCities ?? []);
  const [isLoading, setIsLoading] = useState(cachedCities === null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (cachedCities) return;
    setIsLoading(true);
    setError('');
    try {
      cachedCities = await addressService.getCities();
      setCities(cachedCities);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { cities, isLoading, error, reload: load };
}
