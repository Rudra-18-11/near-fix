import axios from 'axios';

import { CONFIG } from '../constants/config';
import { tokenStorage } from '../utils/storage';

// eslint-disable-next-line import/no-named-as-default-member
export const api = axios.create({
  baseURL: CONFIG.API_BASE_URL || 'http://localhost:8080',
  timeout: CONFIG.REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let onUnauthorizedHandler = null;

export function setOnUnauthorizedHandler(handler) {
  onUnauthorizedHandler = handler;
}

api.interceptors.request.use(
  async (config) => {
    const token = await tokenStorage.getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url || '');
    const isPublicAuthCall =
      url.includes('/api/auth/login') ||
      url.includes('/api/auth/signup') ||
      url.includes('/api/auth/send-otp') ||
      url.includes('/api/auth/verify-otp');

    if (status === 401 && !isPublicAuthCall) {
      await tokenStorage.clearSession();
      if (typeof onUnauthorizedHandler === 'function') {
        onUnauthorizedHandler();
      }
    }

    return Promise.reject(error);
  }
);
