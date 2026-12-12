import type { ApiResponse } from '@/types/api';

// Shapes of the address API replies (BE/docs/backend-api.md, "Profile API").

export type City = {
  id: number;
  name: string;
};

// An address saved in the user's address book.
export type SavedAddress = {
  id: number;
  lineOne: string;
  lineTwo: string;
  cityId: number;
  cityName: string;
  postalCode: string;
  isPrimary: boolean; // the default delivery address
};

// What the address fields hold while the user types (no city chosen yet = null).
export type NewAddress = {
  lineOne: string;
  lineTwo: string;
  cityId: number | null;
  postalCode: string;
};

// A checked address, ready to send to the server.
export type AddressInput = {
  lineOne: string;
  lineTwo: string;
  cityId: number;
  postalCode: string;
  primary?: boolean; // address book only: make it the default delivery address
};

// Every address book change answers with the whole updated list.
export type AddressListResponse = ApiResponse & {
  addresses: SavedAddress[];
};
