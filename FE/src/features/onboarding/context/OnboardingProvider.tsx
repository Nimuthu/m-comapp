import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { StorageKeys } from '@/constants/storageKeys';
import { appStorage } from '@/services/storage/appStorage';

type OnboardingContextValue = {
  hasSeenOnboarding: boolean | null; // null while reading AsyncStorage
  completeOnboarding: () => Promise<void>;
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

// The intro slides show only on the first launch; AsyncStorage remembers that they were seen.
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null);

  useEffect(() => {
    appStorage
      .get<boolean>(StorageKeys.onboardingSeen)
      .then((seen) => setHasSeenOnboarding(seen === true));
  }, []);

  const completeOnboarding = useCallback(async () => {
    await appStorage.set(StorageKeys.onboardingSeen, true);
    setHasSeenOnboarding(true);
  }, []);

  const value = useMemo(
    () => ({ hasSeenOnboarding, completeOnboarding }),
    [hasSeenOnboarding, completeOnboarding],
  );

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding(): OnboardingContextValue {
  const context = use(OnboardingContext);
  if (!context) {
    throw new Error('useOnboarding must be used inside <OnboardingProvider>.');
  }
  return context;
}
