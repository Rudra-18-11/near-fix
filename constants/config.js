export const CONFIG = {
  APP_NAME: 'NearFix Customer',
  API_BASE_URL: (
    process.env.EXPO_PUBLIC_API_URL ||
    process.env.EXPO_PUBLIC_API_BASE_URL ||
    ''
  ).replace(/\/+$/, ''),
  MOCK_DELAY_MS: 250,
  RAZORPAY_KEY_ID: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_nearfix_demo',
  REQUEST_TIMEOUT_MS: 12000,
  CONVENIENCE_FEE: 39,
  GST_RATE: 0.18,
  DEFAULT_COORDS: {
    latitude: 12.9716,
    longitude: 77.6412,
  },
};

export const isBackendConfigured = Boolean(CONFIG.API_BASE_URL);
