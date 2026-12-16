import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'nearfix_jwt_access',
  REFRESH_TOKEN: 'nearfix_jwt_refresh',
  USER_PROFILE: 'nearfix_user_profile',
  ONBOARDING_DONE: 'nearfix_onboarding_seen',
  LOCATION: 'nearfix_selected_location',
  RECENT_SEARCHES: 'nearfix_recent_searches_v1',
  CART: 'nearfix_cart_v1',
  BOOKINGS: 'nearfix_bookings_v1',
  ADDRESSES: 'nearfix_addresses_v1',
  REVIEWS: 'nearfix_user_reviews_v1',
  TICKETS: 'nearfix_support_tickets_v1',
  SETTINGS: 'nearfix_user_settings_v1',
};

// In-memory fallback when SecureStore and Web localStorage are unavailable (e.g., SSR/tests)
const memoryFallback = new Map();

function getWebStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return null;
}

async function canUseSecureStore() {
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

export async function setSecureItem(key, value) {
  const stringVal = String(value);
  if (await canUseSecureStore()) {
    await SecureStore.setItemAsync(key, stringVal, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
    });
    return;
  }
  const webStore = getWebStorage();
  if (webStore) {
    webStore.setItem(key, stringVal);
    return;
  }
  memoryFallback.set(key, stringVal);
}

export async function getSecureItem(key) {
  try {
    if (await canUseSecureStore()) {
      return await SecureStore.getItemAsync(key);
    }
    const webStore = getWebStorage();
    if (webStore) {
      return webStore.getItem(key);
    }
    return memoryFallback.has(key) ? memoryFallback.get(key) : null;
  } catch {
    return null;
  }
}

export async function removeSecureItem(key) {
  if (await canUseSecureStore()) {
    await SecureStore.deleteItemAsync(key);
    return;
  }
  const webStore = getWebStorage();
  if (webStore) {
    webStore.removeItem(key);
    return;
  }
  memoryFallback.delete(key);
}

// Onboarding flag helpers
export async function getOnboardingFlag() {
  try {
    const val = await getSecureItem(STORAGE_KEYS.ONBOARDING_DONE);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function setOnboardingFlag(seen = true) {
  if (seen) {
    await setSecureItem(STORAGE_KEYS.ONBOARDING_DONE, 'true');
  } else {
    await removeSecureItem(STORAGE_KEYS.ONBOARDING_DONE);
  }
}

// Token helpers
export async function getToken() {
  try {
    return await getSecureItem(STORAGE_KEYS.ACCESS_TOKEN);
  } catch {
    return null;
  }
}

export async function setToken(token) {
  await setSecureItem(STORAGE_KEYS.ACCESS_TOKEN, token);
}

export async function clearToken() {
  await removeSecureItem(STORAGE_KEYS.ACCESS_TOKEN);
}

// JSON helpers backed by AsyncStorage (avoids SecureStore 2048-byte limit on native) with web/memory fallback
export async function setJsonItem(key, value) {
  const serialized = JSON.stringify(value);
  try {
    await AsyncStorage.setItem(key, serialized);
    return;
  } catch {
    // Fallback to web localStorage or memory when AsyncStorage is unavailable (SSR/tests)
  }
  const webStore = getWebStorage();
  if (webStore) {
    webStore.setItem(key, serialized);
    return;
  }
  memoryFallback.set(key, serialized);
}

export async function getJsonItem(key, fallback = null) {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw !== null && raw !== undefined) {
      return JSON.parse(raw);
    }
  } catch {
    // Ignore and inspect fallback stores
  }
  try {
    const webStore = getWebStorage();
    let raw = null;
    if (webStore) {
      raw = webStore.getItem(key);
    } else {
      raw = memoryFallback.has(key) ? memoryFallback.get(key) : null;
    }
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const tokenStorage = {
  async saveSession({ accessToken, refreshToken, user }) {
    if (accessToken) await setToken(accessToken);
    if (refreshToken) await setSecureItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    if (user) await setSecureItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(user));
  },
  async getAccessToken() {
    return getToken();
  },
  async getRefreshToken() {
    return getSecureItem(STORAGE_KEYS.REFRESH_TOKEN);
  },
  async getUser() {
    const raw = await getSecureItem(STORAGE_KEYS.USER_PROFILE);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  async clearSession() {
    await Promise.all([
      clearToken(),
      removeSecureItem(STORAGE_KEYS.REFRESH_TOKEN),
      removeSecureItem(STORAGE_KEYS.USER_PROFILE),
    ]);
  },
};

export const onboardingStorage = {
  isSeen: getOnboardingFlag,
  markSeen: () => setOnboardingFlag(true),
  reset: () => setOnboardingFlag(false),
};

export const locationStorage = {
  async getSavedLocation() {
    return getJsonItem(STORAGE_KEYS.LOCATION, null);
  },
  async saveLocation(loc) {
    await setJsonItem(STORAGE_KEYS.LOCATION, loc);
  },
};

export const recentSearchesStorage = {
  async getRecentSearches() {
    const items = await getJsonItem(STORAGE_KEYS.RECENT_SEARCHES, []);
    return Array.isArray(items) ? items : [];
  },
  async addRecentSearch(term) {
    const clean = String(term || '').trim();
    if (!clean) return [];
    const existing = await this.getRecentSearches();
    const updated = [clean, ...existing.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    await setJsonItem(STORAGE_KEYS.RECENT_SEARCHES, updated);
    return updated;
  },
  async clearRecentSearches() {
    await setJsonItem(STORAGE_KEYS.RECENT_SEARCHES, []);
  },
};

export const settingsStorage = {
  async getSettings(fallback = null) {
    return getJsonItem(STORAGE_KEYS.SETTINGS, fallback);
  },
  async saveSettings(settings) {
    await setJsonItem(STORAGE_KEYS.SETTINGS, settings);
  },
};

async function removeJsonKey(key) {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // Ignore AsyncStorage remove failures in non-native environments
  }
  const webStore = getWebStorage();
  if (webStore) {
    webStore.removeItem(key);
  }
  memoryFallback.delete(key);
}

export async function clearUserScopedStorage({ includeOnboarding = false } = {}) {
  await Promise.all([
    tokenStorage.clearSession(),
    removeJsonKey(STORAGE_KEYS.CART),
    removeJsonKey(STORAGE_KEYS.SETTINGS),
    removeJsonKey(STORAGE_KEYS.RECENT_SEARCHES),
    ...(includeOnboarding
      ? [onboardingStorage.reset(), removeJsonKey(STORAGE_KEYS.LOCATION)]
      : []),
  ]);
}
