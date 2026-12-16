import axios from 'axios';

import { CONFIG } from '../constants/config';
import { tokenStorage } from '../utils/storage';

// eslint-disable-next-line import/no-named-as-default-member
export const api = axios.create({
  baseURL: CONFIG.API_BASE_URL || 'http://localhost:8080/api',
  timeout: CONFIG.REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let onUnauthorizedHandler = null;
let unauthorizedInFlight = false;

export function setOnUnauthorizedHandler(handler) {
  onUnauthorizedHandler = handler;
}

export function normalizeApiError(error) {
  // eslint-disable-next-line import/no-named-as-default-member
  const isCanceled = axios.isCancel(error) || error?.code === 'ERR_CANCELED';
  if (isCanceled) {
    const cancelErr = new Error('Request cancelled');
    cancelErr.status = 0;
    cancelErr.fieldErrors = null;
    cancelErr.isCanceled = true;
    cancelErr.isNetworkError = false;
    return cancelErr;
  }

  const response = error?.response;
  if (!response) {
    const isTimeout = error?.code === 'ECONNABORTED';
    const message = isTimeout
      ? 'Request timed out. Please check your connection and try again.'
      : "Can't reach server. Please check your connection and try again.";
    const netErr = new Error(message);
    netErr.status = 0;
    netErr.fieldErrors = null;
    netErr.isNetworkError = true;
    netErr.isCanceled = false;
    netErr.normalized = { status: 0, message, fieldErrors: null };
    return netErr;
  }

  const status = response.status || 500;
  const data = response.data || {};
  const fieldErrors =
    data.fieldErrors && typeof data.fieldErrors === 'object'
      ? data.fieldErrors
      : null;
  const message =
    data.message ||
    data.error ||
    (status === 401
      ? 'Your session has expired. Please sign in again.'
      : 'Something went wrong. Please try again.');

  const normalizedErr = new Error(message);
  normalizedErr.status = status;
  normalizedErr.fieldErrors = fieldErrors;
  normalizedErr.isNetworkError = false;
  normalizedErr.isCanceled = false;
  normalizedErr.response = response;
  normalizedErr.normalized = { status, message, fieldErrors };
  return normalizedErr;
}

api.interceptors.request.use(
  async (config) => {
    const token = await tokenStorage.getAccessToken();
    if (token) {
      unauthorizedInFlight = false;
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return Promise.reject(normalized);
    }

    const url = String(error?.config?.url || '');
    const isPublicAuthCall =
      url.includes('/auth/login') ||
      url.includes('/auth/signup') ||
      url.includes('/auth/send-otp') ||
      url.includes('/auth/verify-otp');

    if (normalized.status === 401 && !isPublicAuthCall && !unauthorizedInFlight) {
      unauthorizedInFlight = true;
      try {
        await tokenStorage.clearSession();
        if (typeof onUnauthorizedHandler === 'function') {
          onUnauthorizedHandler();
        }
      } finally {
        setTimeout(() => {
          unauthorizedInFlight = false;
        }, 1500);
      }
    }

    return Promise.reject(normalized);
  },
);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry helper strictly for idempotent GET requests (network/timeout/5xx only).
 */
export async function getWithRetry(url, config = {}, maxRetries = 2) {
  let attempt = 0;
  while (true) {
    try {
      return await api.get(url, config);
    } catch (err) {
      const canRetry =
        attempt < maxRetries &&
        !err?.isCanceled &&
        !config?.signal?.aborted &&
        (err?.isNetworkError || err?.status === 0 || err?.status >= 500);
      if (!canRetry) {
        throw err;
      }
      attempt += 1;
      await sleep(350 * attempt);
    }
  }
}
