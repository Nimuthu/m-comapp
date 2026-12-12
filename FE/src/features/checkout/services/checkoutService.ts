import { apiRequest } from '@/services/api/client';
import type { ApiResponse } from '@/types/api';

import type { CheckoutSummary, City, PlacedOrder, PlaceOrderInput, SavedAddress } from '../checkout.types';

// Calls used by the checkout screen (BE/docs/backend-api.md, "Checkout API").
export const checkoutService = {
  async getCities(): Promise<City[]> {
    const res = await apiRequest<{ cities?: City[] }>('/data/cities');
    return [...(res.cities ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  },

  async getSavedAddresses(): Promise<SavedAddress[]> {
    const res = await apiRequest<{ addresses?: SavedAddress[] }>('/profiles/addresses');
    return res.addresses ?? [];
  },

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
