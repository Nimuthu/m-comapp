import { apiRequest } from '@/services/api/client';
import type { ApiResponse } from '@/types/api';

import type { CheckoutSummary, PlacedOrder, PlaceOrderInput } from '../checkout.types';

// Calls used by the checkout screen (BE/docs/backend-api.md, "Checkout API").
// Cities and saved addresses come from the addresses feature.
export const checkoutService = {
  // Subtotal now; delivery fee and total once the city is known.
  getSummary(cityId: number | null) {
    return apiRequest<CheckoutSummary>(`/checkout/summary${cityId ? `?cityId=${cityId}` : ''}`);
  },

  async placeOrder(input: PlaceOrderInput): Promise<PlacedOrder> {
    const res = await apiRequest<ApiResponse & { order: PlacedOrder }>('/checkout/place-order', {
      method: 'POST',
      body: input,
    });
    return res.order;
  },
};
