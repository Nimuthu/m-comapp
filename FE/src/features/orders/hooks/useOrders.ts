import { useCallback, useEffect, useState } from 'react';

import { getErrorMessage } from '@/services/api/client';

import type { OrderSummary } from '../orders.types';
import { orderService } from '../services/orderService';

// Loads the "My orders" list. refresh({ silent: true }) updates it without showing a spinner.
export function useOrders() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async ({ silent = false }: { silent?: boolean } = {}) => {
    if (!silent) setIsRefreshing(true);
    try {
      setOrders(await orderService.list());
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refresh({ silent: true });
  }, [refresh]);

  return { orders, isLoading, isRefreshing, error, refresh };
}
