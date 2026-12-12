import { apiRequest } from '@/services/api/client';
import type { ApiResponse } from '@/types/api';

import type { OrderDetails, OrderSummary } from '../orders.types';

type OrderReply = ApiResponse & { order: OrderDetails };

// Calls to the Orders API. The server only ever returns the signed-in user's own orders.
export const orderService = {
  async list(): Promise<OrderSummary[]> {
    const res = await apiRequest<ApiResponse & { orders?: OrderSummary[] }>('/orders');
    return res.orders ?? [];
  },

  async get(orderId: number): Promise<OrderDetails> {
    const res = await apiRequest<OrderReply>(`/orders/${orderId}`);
    return res.order;
  },

  // Only works while the order is still pending; the server puts the items back in stock.
  async cancel(orderId: number): Promise<OrderDetails> {
    const res = await apiRequest<OrderReply>(`/orders/${orderId}/cancel`, { method: 'PUT' });
    return res.order;
  },
};
