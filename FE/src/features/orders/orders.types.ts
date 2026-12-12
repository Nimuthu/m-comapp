// Shapes of the Orders API replies (BE/docs/backend-api.md, "Orders API").

// Worked out by the server from the order and its items:
// PENDING = placed, PACKING = a seller has started on it, DELIVERED = every item delivered.
export type OrderStatus = 'PENDING' | 'PACKING' | 'DELIVERED' | 'CANCELLED';

// One row of the "My orders" list.
export type OrderSummary = {
  orderId: number;
  orderNumber: string; // e.g. "#00012"
  placedAt: string; // already formatted by the server, e.g. "12 Dec 2026, 10:34 PM"
  status: OrderStatus;
  itemCount: number;
  total: number;
  itemSummary: string; // "Jaf Tea and 2 more"
  image: string | null; // first product's photo
};

export type OrderLine = {
  orderItemId: number;
  productId: number;
  title: string;
  image: string | null;
  qty: number;
  price: number; // price of one item when the order was placed
  lineTotal: number;
  status: string; // this item's own status (PENDING, PACKING, DELIVERED, CANCELLED, ...)
};

export type OrderDetails = {
  orderId: number;
  orderNumber: string;
  placedAt: string;
  status: OrderStatus;
  canCancel: boolean; // cash-on-delivery and nothing packed yet
  paymentMethod: string;
  itemCount: number;
  subtotal: number;
  deliveryType: string;
  deliveryFee: number;
  total: number;
  address: string;
  items: OrderLine[];
};
