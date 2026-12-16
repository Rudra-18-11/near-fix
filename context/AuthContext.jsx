import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { setOnUnauthorizedHandler } from '../services/api';
import { authService } from '../services/authService';
import { onboardingStorage, tokenStorage } from '../utils/storage';

export const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);

  const loadSessionFromStorage = useCallback(async () => {
    const [storedToken, storedUser, onboardingSeen] = await Promise.all([
      tokenStorage.getAccessToken(),
      tokenStorage.getUser(),
      onboardingStorage.isSeen(),
    ]);
    return {
      storedToken: storedToken || null,
      storedUser: storedUser || null,
      onboardingSeen: Boolean(onboardingSeen),
    };
  }, []);

  const restoreSession = useCallback(async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const { storedToken, storedUser, onboardingSeen } = await loadSessionFromStorage();
      setHasCompletedOnboarding(onboardingSeen);
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(storedUser);
      } else {
        setToken(null);
        setUser(null);
      }
    } catch {
      // Storage failure falls back cleanly to unauthenticated onboarding state
      setHasCompletedOnboarding(false);
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [loadSessionFromStorage]);

  useEffect(() => {
    setOnUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
    });
    return () => setOnUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { storedToken, storedUser, onboardingSeen } = await loadSessionFromStorage();
        if (!active) return;
        setHasCompletedOnboarding(onboardingSeen);
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(storedUser);
        } else {
          setToken(null);
          setUser(null);
        }
      } catch {
        if (!active) return;
        setHasCompletedOnboarding(false);
        setToken(null);
        setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [loadSessionFromStorage]);

  const completeOnboarding = useCallback(async () => {
    await onboardingStorage.markSeen();
    setHasCompletedOnboarding(true);
  }, []);

  const login = useCallback(async ({ identifier, password }) => {
    const res = await authService.login({ identifier, password });
    await tokenStorage.saveSession({
      accessToken: res.token,
      user: res.user,
    });
    setToken(res.token);
    setUser(res.user);
    return res;
  }, []);

  const signup = useCallback(async ({ name, phone, email, password }) => {
    return authService.signup({ name, phone, email, password });
  }, []);

  const sendOtp = useCallback(async ({ phone }) => {
    return authService.sendOtp({ phone });
  }, []);

  const verifyOtp = useCallback(async ({ phone, otp }) => {
    const res = await authService.verifyOtp({ phone, otp });
    await tokenStorage.saveSession({
      accessToken: res.token,
      user: res.user,
    });
    setToken(res.token);
    setUser(res.user);
    return res;
  }, []);

  const updateUserProfile = useCallback(
    async (updates) => {
      if (!user) return;
      const nextUser = { ...user, ...updates };
      setUser(nextUser);
      await tokenStorage.saveSession({ user: nextUser });
    },
    [user]
  );

  const logout = useCallback(async () => {
    await tokenStorage.clearSession();
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isLoading,
        authError,
        hasCompletedOnboarding,
        restoreSession,
        retryHydration: restoreSession,
        completeOnboarding,
        login,
        signup,
        sendOtp,
        verifyOtp,
        updateUserProfile,
        logout,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used inside AuthProvider');
  return ctx;
}
