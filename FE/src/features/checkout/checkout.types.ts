import type { ApiResponse } from '@/types/api';

export type City = {
  id: number;
  name: string;
};

// A delivery address the user saved in an earlier order.
export type SavedAddress = {
  id: number;
  lineOne: string;
  lineTwo?: string;
  cityId: number;
  cityName: string;
  postalCode?: string;
  isPrimary: boolean;
};

export type NewAddress = {
  lineOne: string;
  lineTwo: string;
  cityId: number | null;
  postalCode: string;
};

// Deliver to a saved address, or to a new one (the server saves it for next time).
export type PlaceOrderInput =
  | { addressId: number }
  | { lineOne: string; lineTwo: string; cityId: number; postalCode: string };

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
