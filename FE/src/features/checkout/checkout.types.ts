import type { AddressInput } from '@/features/addresses/addresses.types';
import type { ApiResponse } from '@/types/api';

// Deliver to a saved address, or to a new one (the server saves it for next time).
export type PlaceOrderInput = { addressId: number } | Omit<AddressInput, 'primary'>;

export type CheckoutSummary = ApiResponse & {
  itemCount: number;
  subtotal: number;
  // Only present once the delivery city is known:
  deliveryType?: string; // "Within City" or "Out of City"
  deliveryFee?: number;
  total?: number;
};

// The order the server answers with after placing it is the same shape as in My orders.
export type { OrderDetails as PlacedOrder } from '@/features/orders/orders.types';
