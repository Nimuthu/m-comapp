import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { StorageKeys } from '@/constants/storageKeys';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { getErrorMessage } from '@/services/api/client';
import { appStorage } from '@/services/storage/appStorage';

import type { CachedCart, CartItem } from '../cart.types';
import { cartService } from '../services/cartService';

export type CartContextValue = {
  items: CartItem[];
  itemCount: number; // total units, shown on the Cart tab badge
  subtotal: number;
  isLoading: boolean; // the first load from the server is still running
  isRefreshing: boolean; // pull-to-refresh
  error: string; // why the last load failed ('' when it worked)
  busyCartIds: number[]; // cart lines with a change still on its way to the server
  refresh: (options?: { silent?: boolean }) => Promise<void>;
  addToCart: (productId: number, qty: number) => Promise<void>;
  setQuantity: (cartId: number, qty: number) => Promise<void>;
  removeItem: (cartId: number) => Promise<void>;
  clearCart: () => void; // after an order: the server has already emptied the cart
};

export const CartContext = createContext<CartContextValue | null>(null);

// The signed-in user's cart, shared by the product screen, the Cart tab (and its badge) and checkout.
// The server is the source of truth; a copy is kept in AsyncStorage so the cart appears instantly
// when the app opens, and still shows while offline.
export function CartProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const userId = status === 'signedIn' && user ? user.id : null;

  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busyCartIds, setBusyCartIds] = useState<number[]>([]);

  // Latest values for the async functions below (they outlive a single render).
  const userIdRef = useRef<number | null>(null);
  const itemsRef = useRef<CartItem[]>([]);

  // Every change goes through here: update the screen and the saved copy together.
  const commit = useCallback((next: CartItem[]) => {
    itemsRef.current = next;
    setItems(next);
    const owner = userIdRef.current;
    if (owner !== null) {
      void appStorage.set<CachedCart>(StorageKeys.cart, { userId: owner, items: next });
    }
  }, []);

  const load = useCallback(async () => {
    const requestedFor = userIdRef.current;
    const fresh = await cartService.load();
    if (requestedFor === userIdRef.current) {
      commit(fresh); // ignore the answer if the user signed out meanwhile
      setError('');
    }
  }, [commit]);

  // Sign in: show the saved copy, then fetch the real cart. Sign out: forget the cart.
  useEffect(() => {
    userIdRef.current = userId;
    if (userId === null) {
      itemsRef.current = [];
      setItems([]);
      setError('');
      if (status === 'signedOut') {
        void appStorage.remove(StorageKeys.cart);
      }
      return;
    }

    let isCurrent = true;
    async function start() {
      setIsLoading(true);
      const saved = await appStorage.get<CachedCart>(StorageKeys.cart);
      if (isCurrent && saved?.userId === userId) {
        itemsRef.current = saved.items;
        setItems(saved.items);
      }
      try {
        await load();
      } catch (err) {
        if (isCurrent) setError(getErrorMessage(err));
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    }
    void start();
    return () => {
      isCurrent = false;
    };
  }, [userId, status, load]);

  const refresh = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!silent) setIsRefreshing(true);
      try {
        await load();
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        if (!silent) setIsRefreshing(false);
      }
    },
    [load],
  );

  const markBusy = useCallback((cartId: number, isBusy: boolean) => {
    setBusyCartIds((ids) => (isBusy ? [...ids, cartId] : ids.filter((id) => id !== cartId)));
  }, []);

  // Throws ApiError with the server's reason (e.g. "Only 3 in stock.") so the screen can show it.
  const addToCart = useCallback(
    async (productId: number, qty: number) => {
      await cartService.add(productId, qty);
      await load().catch(() => undefined); // the add worked; a failed reload only delays the badge
    },
    [load],
  );

  // Changes the number on screen at once, and puts it back if the server says no.
  const setQuantity = useCallback(
    async (cartId: number, qty: number) => {
      const previousQty = itemsRef.current.find((item) => item.cartId === cartId)?.qty;
      commit(itemsRef.current.map((item) => (item.cartId === cartId ? { ...item, qty } : item)));
      markBusy(cartId, true);
      try {
        await cartService.updateQuantity(cartId, qty);
      } catch (err) {
        if (previousQty !== undefined) {
          commit(itemsRef.current.map((item) => (item.cartId === cartId ? { ...item, qty: previousQty } : item)));
        }
        void refresh({ silent: true }); // stock may have changed: get the latest numbers
        throw err;
      } finally {
        markBusy(cartId, false);
      }
    },
    [commit, markBusy, refresh],
  );

  const removeItem = useCallback(
    async (cartId: number) => {
      const before = itemsRef.current;
      commit(before.filter((item) => item.cartId !== cartId));
      markBusy(cartId, true);
      try {
        await cartService.remove(cartId);
      } catch (err) {
        commit(before);
        throw err;
      } finally {
        markBusy(cartId, false);
      }
    },
    [commit, markBusy],
  );

  const clearCart = useCallback(() => commit([]), [commit]);

  const value = useMemo<CartContextValue>(() => {
    const itemCount = items.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    return {
      items,
      itemCount,
      subtotal,
      isLoading,
      isRefreshing,
      error,
      busyCartIds,
      refresh,
      addToCart,
      setQuantity,
      removeItem,
      clearCart,
    };
  }, [items, isLoading, isRefreshing, error, busyCartIds, refresh, addToCart, setQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
