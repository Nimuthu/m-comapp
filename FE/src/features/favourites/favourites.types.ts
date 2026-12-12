// Favourites live only on this phone (AsyncStorage), so the list keeps what it needs to show
// a product without the server: a snapshot of its title, price and photo.
export type FavouriteProduct = {
  productId: number;
  title: string;
  price: number; // as last seen; the product screen always shows the current price
  image: string | null; // server-relative path, see utils/imageUrl.ts
  savedAt: string; // ISO time it was added
};

export type FavouriteInput = Omit<FavouriteProduct, 'savedAt'>;

// What is saved under StorageKeys.favourites: each user's list (newest first), by user id,
// so two people using the same phone keep separate favourites.
export type SavedFavourites = Record<string, FavouriteProduct[]>;
