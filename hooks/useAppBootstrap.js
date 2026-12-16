import { useEffect, useState } from 'react';

import { useAuthContext } from '../context/AuthContext';

const SPLASH_HOLD_MS = 2000;

export function useAppBootstrap({ holdMs = SPLASH_HOLD_MS } = {}) {
  const {
    isLoading: isAuthLoading,
    hasCompletedOnboarding,
    token,
    restoreSession,
  } = useAuthContext();

  const [holdDone, setHoldDone] = useState(holdMs <= 0);

  useEffect(() => {
    if (holdMs <= 0) {
      return undefined;
    }
    let active = true;
    const timer = setTimeout(() => {
      if (active) setHoldDone(true);
    }, holdMs);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [holdMs]);

  return {
    isReady: (holdMs <= 0 || holdDone) && !isAuthLoading,
    storageChecked: !isAuthLoading,
    hasSeenOnboarding: hasCompletedOnboarding,
    token,
    retry: restoreSession,
  };
}
