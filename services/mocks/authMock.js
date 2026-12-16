import { tokenStorage } from '../../utils/storage';
import { normalizeIndianPhone } from '../../utils/validators';

const MOCK_AUTH_DELAY_MS = 600;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createApiError(message, status = 400, fieldErrors = null) {
  const err = new Error(message);
  err.status = status;
  err.fieldErrors = fieldErrors;
  err.response = { status, data: { message, fieldErrors } };
  return err;
}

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

export const authMock = {
  async signup({ name, phone, email }) {
    await wait(MOCK_AUTH_DELAY_MS);
    const cleanPhone = normalizeIndianPhone(phone);
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();

    pendingMockSignupUser = {
      id: `cust-${Date.now().toString(36)}`,
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
    };
    mockUsers.set(cleanPhone, pendingMockSignupUser);
    if (cleanEmail) mockUsers.set(cleanEmail, pendingMockSignupUser);

    return { message: 'OTP sent successfully', otpSent: true };
  },

  async login({ identifier, password }) {
    await wait(MOCK_AUTH_DELAY_MS);
    const cleanIdentifier = String(identifier || '').trim();
    const lookupKey = cleanIdentifier.includes('@')
      ? cleanIdentifier.toLowerCase()
      : normalizeIndianPhone(cleanIdentifier);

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
  },

  async sendOtp() {
    await wait(MOCK_AUTH_DELAY_MS);
    return { message: 'OTP sent successfully', otpSent: true };
  },

  async verifyOtp({ phone, otp }) {
    await wait(MOCK_AUTH_DELAY_MS);
    const cleanPhone = normalizeIndianPhone(phone);
    const cleanOtp = String(otp || '').trim();
    if (cleanOtp !== '123456') {
      throw createApiError('Invalid OTP', 400, { otp: 'Invalid OTP' });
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
  },

  async getMe() {
    await wait(150);
    return tokenStorage.getUser();
  },
};
