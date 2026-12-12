import type { ApiResponse } from '@/types/api';

// One line in the cart: a product batch and how many of it the user wants.
export type CartItem = {
  cartId: number;
  productId: number;
  stockId: number;
  title: string;
  price: number;
  qty: number;
  availableQty: number; // in stock right now; may drop below qty if others buy first
  images: string[];
};

export type CartResponse = ApiResponse & {
  cartList?: CartItem[];
};

// What is saved in AsyncStorage, so a cart is never shown to a different user.
export type CachedCart = {
  userId: number;
  items: CartItem[];
};
