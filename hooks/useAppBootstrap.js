import { useCallback, useEffect, useState } from 'react';

import { useAuthContext } from '../context/AuthContext';
import { getOnboardingFlag, getToken } from '../utils/storage';

const SPLASH_HOLD_MS = 2000;

export function useAppBootstrap() {
  const {
    isLoading: isAuthLoading,
    hasCompletedOnboarding,
    token: contextToken,
    restoreSession,
  } = useAuthContext();

  const [holdDone, setHoldDone] = useState(false);
  const [storedOnboarding, setStoredOnboarding] = useState(false);
  const [storedToken, setStoredToken] = useState(null);
  const [storageChecked, setStorageChecked] = useState(false);

  const checkStorage = useCallback(async () => {
    try {
      const [seen, jwt] = await Promise.all([
        getOnboardingFlag(),
        getToken(),
      ]);
      setStoredOnboarding(Boolean(seen));
      setStoredToken(jwt || null);
    } catch {
      setStoredOnboarding(false);
      setStoredToken(null);
    } finally {
      setStorageChecked(true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) setHoldDone(true);
    }, SPLASH_HOLD_MS);

    (async () => {
      try {
        const [seen, jwt] = await Promise.all([
          getOnboardingFlag(),
          getToken(),
        ]);
        if (!active) return;
        setStoredOnboarding(Boolean(seen));
        setStoredToken(jwt || null);
      } catch {
        if (!active) return;
        setStoredOnboarding(false);
        setStoredToken(null);
      } finally {
        if (active) setStorageChecked(true);
      }
    })();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const retry = useCallback(async () => {
    setStorageChecked(false);
    await Promise.all([restoreSession(), checkStorage()]);
  }, [checkStorage, restoreSession]);

  const effectiveOnboarding = hasCompletedOnboarding || storedOnboarding;
  const effectiveToken = contextToken || (!isAuthLoading ? null : storedToken);

  return {
    isReady: holdDone && storageChecked && !isAuthLoading,
    storageChecked: storageChecked && !isAuthLoading,
    hasSeenOnboarding: effectiveOnboarding,
    token: effectiveToken,
    retry,
  };
}
