import { apiRequest } from '@/services/api/client';
import type { ApiResponse } from '@/types/api';

import type { CartItem, CartResponse } from '../cart.types';

// Calls to the cart endpoints of the Hercey API (BE/docs/backend-api.md, "Cart API").
// The server knows whose cart it is from the login token.
export const cartService = {
  async load(): Promise<CartItem[]> {
    const res = await apiRequest<CartResponse>('/user-carts/load-cart');
    return res.cartList ?? [];
  },

  add(productId: number, qty: number) {
    return apiRequest<ApiResponse>(`/user-carts/cart?productId=${productId}&qty=${qty}`, { method: 'POST' });
  },

  updateQuantity(cartId: number, qty: number) {
    return apiRequest<ApiResponse>(`/user-carts/update-qty?cartItemId=${cartId}&qty=${qty}`, { method: 'PUT' });
  },

  remove(cartId: number) {
    return apiRequest<ApiResponse>(`/user-carts/remove?cartItemId=${cartId}`, { method: 'DELETE' });
  },
};
