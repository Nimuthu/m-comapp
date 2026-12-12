import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { StorageKeys } from '@/constants/storageKeys';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { appStorage } from '@/services/storage/appStorage';

import type { FavouriteInput, FavouriteProduct, SavedFavourites } from '../favourites.types';

const MAX_FAVOURITES = 100; // the oldest drop off after this

export type FavouritesContextValue = {
  favourites: FavouriteProduct[]; // newest first
  isLoaded: boolean; // the saved list has been read from the phone
  isFavourite: (productId: number) => boolean;
  toggleFavourite: (product: FavouriteInput) => void;
  removeFavourite: (productId: number) => void;
  refreshFavourite: (product: FavouriteInput) => void; // keep the saved title, price and photo up to date
};

export const FavouritesContext = createContext<FavouritesContextValue | null>(null);

// The signed-in user's favourite products. Unlike the cart, they are not on the server:
// AsyncStorage is the only copy, so they stay after signing out and work offline.
export function FavouritesProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const userId = status === 'signedIn' && user ? user.id : null;

  const [favourites, setFavourites] = useState<FavouriteProduct[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const userIdRef = useRef<number | null>(null);
  const favouritesRef = useRef<FavouriteProduct[]>([]);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  // Load the list of whoever is signed in; show nothing while signed out.
  useEffect(() => {
    userIdRef.current = userId;
    favouritesRef.current = [];
    setFavourites([]);
    setIsLoaded(false);
    if (userId === null) return;

    let isCurrent = true;
    void appStorage.get<SavedFavourites>(StorageKeys.favourites).then((saved) => {
      if (!isCurrent) return;
      const mine = saved?.[userId];
      const list = Array.isArray(mine) ? mine : [];
      favouritesRef.current = list;
      setFavourites(list);
      setIsLoaded(true);
    });
    return () => {
      isCurrent = false;
    };
  }, [userId]);

  // Every change goes through here: update the screen at once, then save.
  // Saves run one after another, so a quick tap-tap can't save an older list last.
  const commit = useCallback((next: FavouriteProduct[]) => {
    favouritesRef.current = next;
    setFavourites(next);
    const owner = userIdRef.current;
    if (owner === null) return;
    saveQueue.current = saveQueue.current
      .then(async () => {
        const saved = (await appStorage.get<SavedFavourites>(StorageKeys.favourites)) ?? {};
        await appStorage.set<SavedFavourites>(StorageKeys.favourites, { ...saved, [owner]: next });
      })
      .catch(() => undefined); // storage full or unavailable: the list still works until the app closes
  }, []);

  const removeFavourite = useCallback(
    (productId: number) => commit(favouritesRef.current.filter((item) => item.productId !== productId)),
    [commit],
  );

  const toggleFavourite = useCallback(
    (product: FavouriteInput) => {
      const current = favouritesRef.current;
      if (current.some((item) => item.productId === product.productId)) {
        removeFavourite(product.productId);
      } else {
        commit([{ ...product, savedAt: new Date().toISOString() }, ...current].slice(0, MAX_FAVOURITES));
      }
    },
    [commit, removeFavourite],
  );

  const refreshFavourite = useCallback(
    (product: FavouriteInput) => {
      const current = favouritesRef.current;
      const saved = current.find((item) => item.productId === product.productId);
      if (!saved || (saved.title === product.title && saved.price === product.price && saved.image === product.image)) {
        return;
      }
      commit(current.map((item) => (item.productId === product.productId ? { ...item, ...product } : item)));
    },
    [commit],
  );

  const value = useMemo<FavouritesContextValue>(() => {
    const savedIds = new Set(favourites.map((item) => item.productId));
    return {
      favourites,
      isLoaded,
      isFavourite: (productId: number) => savedIds.has(productId),
      toggleFavourite,
      removeFavourite,
      refreshFavourite,
    };
  }, [favourites, isLoaded, toggleFavourite, removeFavourite, refreshFavourite]);

  return <FavouritesContext.Provider value={value}>{children}</FavouritesContext.Provider>;
}
