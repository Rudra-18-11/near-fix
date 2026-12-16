import { USE_MOCKS } from '../constants/config';
import { normalizeIndianPhone } from '../utils/validators';
import { api, getWithRetry } from './api';
import { authMock } from './mocks/authMock';

export async function signup({ name, phone, email, password }) {
  const cleanPhone = normalizeIndianPhone(phone);
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim();

  if (USE_MOCKS) {
    return authMock.signup({
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      password,
    });
  }

  const { data } = await api.post('/auth/signup', {
    name: cleanName,
    phone: cleanPhone,
    email: cleanEmail || null,
    password,
  });
  return data;
}

export async function login({ identifier, password }) {
  const cleanIdentifier = String(identifier || '').trim();
  const lookupKey = cleanIdentifier.includes('@')
    ? cleanIdentifier.toLowerCase()
    : normalizeIndianPhone(cleanIdentifier);

  if (USE_MOCKS) {
    return authMock.login({ identifier: lookupKey, password });
  }

  const { data } = await api.post('/auth/login', {
    identifier: lookupKey,
    password,
  });
  return data;
}

export async function sendOtp({ phone }) {
  const cleanPhone = normalizeIndianPhone(phone);

  if (USE_MOCKS) {
    return authMock.sendOtp({ phone: cleanPhone });
  }

  const { data } = await api.post('/auth/send-otp', { phone: cleanPhone });
  return data;
}

export async function verifyOtp({ phone, otp }) {
  const cleanPhone = normalizeIndianPhone(phone);
  const cleanOtp = String(otp || '').trim();

  if (USE_MOCKS) {
    return authMock.verifyOtp({ phone: cleanPhone, otp: cleanOtp });
  }

  const { data } = await api.post('/auth/verify-otp', {
    phone: cleanPhone,
    otp: cleanOtp,
  });
  return data;
}

export async function getMe({ signal } = {}) {
  if (USE_MOCKS) {
    return authMock.getMe();
  }

  const { data } = await getWithRetry('/users/me', { signal });
  return data;
}

export const authService = {
  signup,
  login,
  sendOtp,
  verifyOtp,
  getMe,
};
