import * as SecureStore from 'expo-secure-store';

import { SecureKeys } from '@/constants/storageKeys';

// The login token is a password-equivalent, so it goes to the encrypted SecureStore,
// never to AsyncStorage.
export type StoredSession = {
  token: string;
  expiresAt: string; // ISO time in UTC, e.g. 2027-01-11T10:15:30Z
};

export const secureSession = {
  async load(): Promise<StoredSession | null> {
    try {
      const raw = await SecureStore.getItemAsync(SecureKeys.session);
      return raw ? (JSON.parse(raw) as StoredSession) : null;
    } catch {
      return null;
    }
  },

  async save(session: StoredSession): Promise<void> {
    await SecureStore.setItemAsync(SecureKeys.session, JSON.stringify(session));
  },

  async clear(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(SecureKeys.session);
    } catch {
      // Nothing saved, or storage unavailable: signing out must still succeed.
    }
  },
};

export function isSessionExpired(session: StoredSession): boolean {
  const expiresAt = Date.parse(session.expiresAt);
  // An unreadable date is left to the server to judge.
  return !Number.isNaN(expiresAt) && expiresAt <= Date.now();
}
