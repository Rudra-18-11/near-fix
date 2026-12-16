import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { USE_MOCKS } from '../constants/config';
import { setOnUnauthorizedHandler } from '../services/api';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import {
  clearUserScopedStorage,
  onboardingStorage,
  tokenStorage,
} from '../utils/storage';

export const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [authClearReason, setAuthClearReason] = useState(null);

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

  const verifyStoredSession = useCallback(
    async ({ signal } = {}) => {
      const { storedToken, storedUser, onboardingSeen } =
        await loadSessionFromStorage();
      setHasCompletedOnboarding(onboardingSeen);

      if (!storedToken) {
        return { token: null, user: null, onboardingSeen };
      }

      if (USE_MOCKS) {
        return storedUser
          ? { token: storedToken, user: storedUser, onboardingSeen }
          : { token: null, user: null, onboardingSeen };
      }

      try {
        const freshUser = await authService.getMe({ signal });
        if (freshUser) {
          await tokenStorage.saveSession({ user: freshUser });
          return { token: storedToken, user: freshUser, onboardingSeen };
        }
        await tokenStorage.clearSession();
        return { token: null, user: null, onboardingSeen };
      } catch (err) {
        if (err?.isCanceled) throw err;
        if (err?.isNetworkError && storedUser) {
          return { token: storedToken, user: storedUser, onboardingSeen };
        }
        await tokenStorage.clearSession();
        return { token: null, user: null, onboardingSeen };
      }
    },
    [loadSessionFromStorage],
  );

  const restoreSession = useCallback(async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const session = await verifyStoredSession();
      setAuthClearReason(null);
      setToken(session.token);
      setUser(session.user);
    } catch (err) {
      if (!err?.isCanceled) {
        setHasCompletedOnboarding(false);
        setToken(null);
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, [verifyStoredSession]);

  useEffect(() => {
    setOnUnauthorizedHandler(() => {
      setAuthClearReason('expired');
      setToken(null);
      setUser(null);
    });
    return () => setOnUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    (async () => {
      try {
        const session = await verifyStoredSession({ signal: controller.signal });
        if (!active) return;
        setAuthClearReason(null);
        setToken(session.token);
        setUser(session.user);
      } catch (err) {
        if (!active || err?.isCanceled) return;
        setHasCompletedOnboarding(false);
        setToken(null);
        setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [verifyStoredSession]);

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
    setAuthClearReason(null);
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
    setAuthClearReason(null);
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
    await clearUserScopedStorage({ includeOnboarding: false });
    setAuthClearReason('manual');
    setToken(null);
    setUser(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    await userService.deleteAccount();
    setAuthClearReason('manual');
    setHasCompletedOnboarding(false);
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isLoading,
      authError,
      authClearReason,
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
      deleteAccount,
    }),
    [
      authClearReason,
      authError,
      completeOnboarding,
      deleteAccount,
      hasCompletedOnboarding,
      isLoading,
      login,
      logout,
      restoreSession,
      sendOtp,
      signup,
      token,
      updateUserProfile,
      user,
      verifyOtp,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used inside AuthProvider');
  return ctx;
}
