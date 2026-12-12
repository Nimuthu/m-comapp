import { apiRequest } from '@/services/api/client';

import type { AddressInput, AddressListResponse, City, SavedAddress } from '../addresses.types';

// The user's address book (create, read, update, delete) and the list of cities.
// Each change returns the updated list, already sorted: default address first, then newest.
export const addressService = {
  async getCities(): Promise<City[]> {
    const res = await apiRequest<{ cities?: City[] }>('/data/cities');
    return [...(res.cities ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  },

  async list(): Promise<SavedAddress[]> {
    const res = await apiRequest<AddressListResponse>('/profiles/addresses');
    return res.addresses ?? [];
  },

  add(input: AddressInput) {
    return apiRequest<AddressListResponse>('/profiles/addresses', { method: 'POST', body: input });
  },

  update(addressId: number, input: AddressInput) {
    return apiRequest<AddressListResponse>(`/profiles/addresses/${addressId}`, { method: 'PUT', body: input });
  },

  setPrimary(addressId: number) {
    return apiRequest<AddressListResponse>(`/profiles/addresses/${addressId}/primary`, { method: 'PUT' });
  },

  remove(addressId: number) {
    return apiRequest<AddressListResponse>(`/profiles/addresses/${addressId}`, { method: 'DELETE' });
  },
};
