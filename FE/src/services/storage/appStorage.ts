import AsyncStorage from '@react-native-async-storage/async-storage';

import type { StorageKey } from '@/constants/storageKeys';

// Small typed wrapper around AsyncStorage: values are saved as JSON.
export const appStorage = {
  async get<T>(key: StorageKey): Promise<T | null> {
    try {
      const raw = await AsyncStorage.getItem(key);
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch {
      return null; // unreadable or corrupted value: behave as if nothing was saved
    }
  },

  async set<T>(key: StorageKey, value: T): Promise<void> {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  },

  async remove(key: StorageKey): Promise<void> {
    await AsyncStorage.removeItem(key);
  },
};
