import { useCallback, useEffect, useState } from 'react';

import { getErrorMessage } from '@/services/api/client';

import type { AddressListResponse, SavedAddress } from '../addresses.types';
import { addressService } from '../services/addressService';

// The address book screen's data: the list, plus "make default" and "delete".
// The actions throw the server's message for the screen to show.
export function useAddressBook() {
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const reload = useCallback(async () => {
    try {
      setAddresses(await addressService.list());
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const run = useCallback(async (addressId: number, change: () => Promise<AddressListResponse>) => {
    setBusyId(addressId);
    try {
      const res = await change();
      setAddresses(res.addresses ?? []);
      return res.message;
    } finally {
      setBusyId(null);
    }
  }, []);

  const setPrimary = useCallback(
    (addressId: number) => run(addressId, () => addressService.setPrimary(addressId)),
    [run],
  );
  const remove = useCallback((addressId: number) => run(addressId, () => addressService.remove(addressId)), [run]);

  return { addresses, isLoading, error, busyId, reload, setPrimary, remove };
}
