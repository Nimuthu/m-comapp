import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { StorageKeys } from '@/constants/storageKeys';
import { ApiError, setAuthToken, setUnauthorizedHandler } from '@/services/api/client';
import { appStorage } from '@/services/storage/appStorage';
import { isSessionExpired, secureSession } from '@/services/storage/secureSession';

import type { LoginInput, User } from '../auth.types';
import { authService } from '../services/authService';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

export type AuthContextValue = {
  status: AuthStatus;
  user: User | null;
  signIn: (input: LoginInput) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (user: User) => Promise<void>; // after the profile was edited
};

export const AuthContext = createContext<AuthContextValue | null>(null);

// Holds who is signed in, and implements "Remember me":
// - ticked:   the token goes to SecureStore, so the next app launch signs in automatically.
// - unticked: the token stays in memory only, so closing the app signs the user out.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    setStatus('signedOut');
    await Promise.all([secureSession.clear(), appStorage.remove(StorageKeys.cachedUser)]);
  }, []);

  // Any request that comes back 401 (token expired, revoked, or the password was reset
  // on another device) signs the user out, and the router sends them to the login screen.
  useEffect(() => {
    setUnauthorizedHandler(() => void clearSession());
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  // On launch: sign in again with a remembered token, if there is a valid one.
  useEffect(() => {
    async function restoreSession() {
      const saved = await secureSession.load();
      if (!saved || isSessionExpired(saved)) {
        await clearSession();
        return;
      }

      setAuthToken(saved.token);
      try {
        const { user: currentUser } = await authService.getCurrentUser();
        await appStorage.set(StorageKeys.cachedUser, currentUser);
        setUser(currentUser);
        setStatus('signedIn');
      } catch (error) {
        // Offline: trust the saved token and show the last known profile.
        // The next request that reaches the server will check the token again.
        const cachedUser = await appStorage.get<User>(StorageKeys.cachedUser);
        if (error instanceof ApiError && error.httpStatus === 0 && cachedUser) {
          setUser(cachedUser);
          setStatus('signedIn');
        } else {
          await clearSession();
        }
      }
    }
    void restoreSession();
  }, [clearSession]);

  const signIn = useCallback(async (input: LoginInput) => {
    const email = input.email.trim().toLowerCase();
    const result = await authService.login({ ...input, email });

    setAuthToken(result.token);
    if (input.rememberMe) {
      await Promise.all([
        secureSession.save({ token: result.token, expiresAt: result.expiresAt }),
        appStorage.set(StorageKeys.rememberedEmail, email),
        appStorage.set(StorageKeys.cachedUser, result.user),
      ]);
    } else {
      await Promise.all([
        secureSession.clear(),
        appStorage.remove(StorageKeys.rememberedEmail),
        appStorage.remove(StorageKeys.cachedUser),
      ]);
    }
    setUser(result.user);
    setStatus('signedIn');
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authService.logout(); // revokes the token on the server
    } catch {
      // Offline or token already invalid: still sign out on this device.
    }
    await clearSession();
  }, [clearSession]);

  // Shows the edited profile everywhere, and refreshes the saved copy if "Remember me" keeps one.
  const updateUser = useCallback(async (updated: User) => {
    setUser(updated);
    if (await appStorage.get<User>(StorageKeys.cachedUser)) {
      await appStorage.set(StorageKeys.cachedUser, updated);
    }
  }, []);

  const value = useMemo(
    () => ({ status, user, signIn, signOut, updateUser }),
    [status, user, signIn, signOut, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
