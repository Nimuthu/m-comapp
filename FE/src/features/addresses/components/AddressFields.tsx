import { View } from 'react-native';

import { TextField } from '@/components/ui/TextField';
import { isValid, validateAddressLine, validatePostalCode } from '@/utils/validation';

import type { AddressInput, City, NewAddress } from '../addresses.types';

import { CityPicker } from './CityPicker';

export type AddressErrors = Partial<Record<keyof NewAddress, string>>;

export const EMPTY_ADDRESS: NewAddress = { lineOne: '', lineTwo: '', cityId: null, postalCode: '' };

// Same rules as the server (ProfileService.validateAddress). Returns the errors, and the
// trimmed address when there are none.
export function checkAddress(address: NewAddress): { errors: AddressErrors; input: AddressInput | null } {
  const errors: AddressErrors = {
    lineOne: validateAddressLine(address.lineOne, 'Address line 1', true),
    lineTwo: validateAddressLine(address.lineTwo, 'Address line 2', false),
    cityId: address.cityId === null ? 'Please select your city.' : undefined,
    postalCode: validatePostalCode(address.postalCode),
  };
  if (!isValid(errors) || address.cityId === null) {
    return { errors, input: null };
  }
  return {
    errors,
    input: {
      lineOne: address.lineOne.trim(),
      lineTwo: address.lineTwo.trim(),
      cityId: address.cityId,
      postalCode: address.postalCode.trim(),
    },
  };
}

type AddressFieldsProps = {
  value: NewAddress;
  errors: AddressErrors;
  cities: City[];
  onChange: <K extends keyof NewAddress>(field: K, value: NewAddress[K]) => void;
};

// The four address inputs, used at checkout ("deliver to a new address") and in the address book.
export function AddressFields({ value, errors, cities, onChange }: AddressFieldsProps) {
  return (
    <View>
      <TextField
        label="Address line 1"
        icon="home-outline"
        placeholder="House no. and street"
        value={value.lineOne}
        onChangeText={(text) => onChange('lineOne', text)}
        error={errors.lineOne}
        maxLength={45}
        autoComplete="street-address"
      />
      <TextField
        label="Address line 2 (optional)"
        icon="navigate-outline"
        placeholder="Area or landmark"
        value={value.lineTwo}
        onChangeText={(text) => onChange('lineTwo', text)}
        error={errors.lineTwo}
        maxLength={45}
      />
      <CityPicker
        label="City"
        cities={cities}
        value={value.cityId}
        onChange={(cityId) => onChange('cityId', cityId)}
        error={errors.cityId}
      />
      <TextField
        label="Postal code"
        icon="mail-outline"
        placeholder="e.g. 00300"
        value={value.postalCode}
        onChangeText={(text) => onChange('postalCode', text.replace(/\D/g, ''))}
        error={errors.postalCode}
        keyboardType="number-pad"
        maxLength={5}
        autoComplete="postal-code"
      />
    </View>
  );
}
