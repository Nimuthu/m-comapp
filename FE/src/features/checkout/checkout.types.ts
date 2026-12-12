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

export type PlacedOrderLine = {
  productId: number;
  title: string;
  qty: number;
  price: number;
  lineTotal: number;
};

export type PlacedOrder = {
  orderId: number;
  orderNumber: string; // e.g. "#00012"
  orderStatus: string; // "PENDING" until the seller packs and delivers it
  paymentMethod: string;
  itemCount: number;
  subtotal: number;
  deliveryType: string;
  deliveryFee: number;
  total: number;
  address: string;
  items: PlacedOrderLine[];
};
