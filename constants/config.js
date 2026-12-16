import Constants from 'expo-constants';

function normalizeEnvName(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (raw === 'prod' || raw === 'production') return 'production';
  if (raw === 'stage' || raw === 'staging' || raw === 'preview') return 'staging';
  return 'development';
}

function parseBoolEnv(rawValue, fallback) {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return fallback;
  }
  const normalized = String(rawValue).trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return fallback;
}

function normalizeApiBaseUrl(url) {
  if (!url) return '';
  return url.endsWith('/api') ? url : `${url}/api`;
}

export const APP_ENV = normalizeEnvName(
  process.env.EXPO_PUBLIC_APP_ENV ||
    Constants.expoConfig?.extra?.appEnv ||
    'development',
);

export const IS_DEV = APP_ENV === 'development';
export const IS_STAGING = APP_ENV === 'staging';
export const IS_PROD = APP_ENV === 'production';

const rawApiUrl = (
  process.env.EXPO_PUBLIC_API_URL ||
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

const rawMocksFlag = String(process.env.EXPO_PUBLIC_USE_MOCKS || '')
  .trim()
  .toLowerCase();

export const USE_MOCKS =
  rawMocksFlag === 'true' || (rawMocksFlag !== 'false' && !rawApiUrl);

export const FEATURE_FLAGS = {
  payments: parseBoolEnv(process.env.EXPO_PUBLIC_ENABLE_PAYMENTS, true),
  payAfterService: parseBoolEnv(
    process.env.EXPO_PUBLIC_ENABLE_PAY_AFTER_SERVICE,
    true,
  ),
  pushNotifications: parseBoolEnv(
    process.env.EXPO_PUBLIC_ENABLE_PUSH_NOTIFICATIONS,
    !IS_DEV,
  ),
  debugTools: parseBoolEnv(
    process.env.EXPO_PUBLIC_ENABLE_DEBUG_TOOLS,
    !IS_PROD,
  ),
};

export const CONFIG = {
  APP_NAME: Constants.expoConfig?.name || 'NearFix Customer',
  APP_ENV,
  API_BASE_URL: normalizeApiBaseUrl(rawApiUrl),
  USE_MOCKS,
  FEATURE_FLAGS,
  MOCK_DELAY_MS: 250,
  RAZORPAY_KEY_ID: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || '',
  SENTRY_DSN: process.env.EXPO_PUBLIC_SENTRY_DSN || '',
  REQUEST_TIMEOUT_MS: 15000,
  CONVENIENCE_FEE: 39,
  GST_RATE: 0.18,
  DEFAULT_COORDS: {
    latitude: 12.9716,
    longitude: 77.6412,
  },
};

export const isBackendConfigured = !USE_MOCKS && Boolean(CONFIG.API_BASE_URL);
