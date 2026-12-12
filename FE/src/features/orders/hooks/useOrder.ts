import { useCallback, useEffect, useState } from 'react';

import { getErrorMessage } from '@/services/api/client';

import type { OrderDetails } from '../orders.types';
import { orderService } from '../services/orderService';

// Loads one order for the details screen, and cancels it.
export function useOrder(orderId: number) {
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  const load = useCallback(async () => {
    if (!Number.isInteger(orderId) || orderId <= 0) {
      setError('This order link is not valid.');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      setOrder(await orderService.get(orderId));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Throws the server's message (e.g. "already being packed") for the screen to show.
  const cancel = useCallback(async () => {
    setIsCancelling(true);
    try {
      setOrder(await orderService.cancel(orderId));
    } finally {
      setIsCancelling(false);
    }
  }, [orderId]);

  return { order, isLoading, error, reload: load, cancel, isCancelling };
}
