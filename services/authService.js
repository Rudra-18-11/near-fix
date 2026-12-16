import { isBackendConfigured } from '../constants/config';
import { normalizeIndianPhone } from '../utils/validators';
import { api } from './api';

const MOCK_AUTH_DELAY_MS = 700;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createApiError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  err.response = { status, data: { message } };
  return err;
}

// In-memory mock user registry for Phases 3-7 so signup -> OTP -> login works end-to-end
const mockUsers = new Map([
  [
    'aarav@nearfix.demo',
    {
      id: 'cust-101',
      name: 'Aarav Mehta',
      phone: '9845012345',
      email: 'aarav@nearfix.demo',
    },
  ],
  [
    '9845012345',
    {
      id: 'cust-101',
      name: 'Aarav Mehta',
      phone: '9845012345',
      email: 'aarav@nearfix.demo',
    },
  ],
]);

let pendingMockSignupUser = null;

export async function signup({ name, phone, email, password }) {
  const cleanPhone = normalizeIndianPhone(phone);
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim();

  if (isBackendConfigured) {
    const { data } = await api.post('/api/auth/signup', {
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      password,
    });
    return data;
  }

  await wait(MOCK_AUTH_DELAY_MS);
  pendingMockSignupUser = {
    id: `cust-${Date.now().toString(36)}`,
    name: cleanName,
    phone: cleanPhone,
    email: cleanEmail,
  };
  mockUsers.set(cleanPhone, pendingMockSignupUser);
  mockUsers.set(cleanEmail, pendingMockSignupUser);

  return {
    message: 'OTP sent successfully',
    otpSent: true,
  };
}

export async function login({ identifier, password }) {
  const cleanIdentifier = String(identifier || '').trim();
  const lookupKey = cleanIdentifier.includes('@')
    ? cleanIdentifier.toLowerCase()
    : normalizeIndianPhone(cleanIdentifier);

  if (isBackendConfigured) {
    const { data } = await api.post('/api/auth/login', {
      identifier: lookupKey,
      password,
    });
    return data;
  }

  await wait(MOCK_AUTH_DELAY_MS);
  if (String(password || '').length < 6) {
    throw createApiError('Invalid credentials', 401);
  }

  const existingUser = mockUsers.get(lookupKey) || {
    id: `cust-${Date.now().toString(36)}`,
    name: cleanIdentifier.includes('@')
      ? cleanIdentifier.split('@')[0]
      : 'NearFix Customer',
    phone: cleanIdentifier.includes('@') ? '9845012345' : lookupKey,
    email: cleanIdentifier.includes('@')
      ? lookupKey
      : `user${lookupKey.slice(-4)}@nearfix.demo`,
  };

  return {
    token: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${Date.now().toString(36)}.mock`,
    user: existingUser,
  };
}

export async function sendOtp({ phone }) {
  const cleanPhone = normalizeIndianPhone(phone);

  if (isBackendConfigured) {
    const { data } = await api.post('/api/auth/send-otp', { phone: cleanPhone });
    return data;
  }

  await wait(MOCK_AUTH_DELAY_MS);
  return {
    message: 'OTP resent successfully',
    otpSent: true,
  };
}

export async function verifyOtp({ phone, otp }) {
  const cleanPhone = normalizeIndianPhone(phone);
  const cleanOtp = String(otp || '').trim();

  if (isBackendConfigured) {
    const { data } = await api.post('/api/auth/verify-otp', {
      phone: cleanPhone,
      otp: cleanOtp,
    });
    return data;
  }

  await wait(MOCK_AUTH_DELAY_MS);
  if (cleanOtp !== '123456') {
    throw createApiError('Invalid OTP', 400);
  }

  const user =
    mockUsers.get(cleanPhone) ||
    pendingMockSignupUser || {
      id: `cust-${Date.now().toString(36)}`,
      name: 'NearFix Customer',
      phone: cleanPhone || '9845012345',
      email: `user${(cleanPhone || '0000').slice(-4)}@nearfix.demo`,
    };

  return {
    token: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${Date.now().toString(36)}.verified`,
    user,
  };
}

export async function getMe() {
  if (isBackendConfigured) {
    const { data } = await api.get('/api/users/me');
    return data;
  }

  await wait(250);
  return {
    user: pendingMockSignupUser || mockUsers.get('aarav@nearfix.demo'),
  };
}

export const authService = {
  signup,
  login,
  sendOtp,
  verifyOtp,
  getMe,
};
