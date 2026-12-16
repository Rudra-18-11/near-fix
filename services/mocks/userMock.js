import { COLORS } from '../../constants/theme';
import {
  clearUserScopedStorage,
  settingsStorage,
  tokenStorage,
} from '../../utils/storage';

const MOCK_DELAY_MS = 450;

export const DEFAULT_USER_SETTINGS = {
  pushNotifications: true,
  bookingReminders: true,
  promotionalOffers: false,
  language: 'English',
  themeMode: 'Light',
};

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

export const userMock = {
  async getProfile() {
    await wait(MOCK_DELAY_MS);
    const user = await tokenStorage.getUser();
    if (!user) {
      throw createApiError('User session not found. Please sign in again.', 401);
    }
    return {
      avatarColor: COLORS.primary,
      ...user,
    };
  },

  async updateProfile(payload) {
    await wait(MOCK_DELAY_MS);
    const current = (await tokenStorage.getUser()) || {};
    const updated = {
      avatarColor: COLORS.primary,
      ...current,
      ...payload,
    };
    await tokenStorage.saveSession({ user: updated });
    return updated;
  },

  async changePassword({ currentPassword, newPassword }) {
    await wait(MOCK_DELAY_MS);
    if (String(currentPassword || '').trim().length < 6) {
      throw createApiError(
        'Current password is incorrect (min 6 chars in demo).',
        400,
        { currentPassword: 'Current password is incorrect.' },
      );
    }
    if (String(newPassword || '').trim().length < 6) {
      throw createApiError('New password must be at least 6 characters.', 400, {
        newPassword: 'Use at least 6 characters.',
      });
    }
    if (currentPassword === newPassword) {
      throw createApiError(
        'New password must differ from current password.',
        400,
        { newPassword: 'New password must differ from current password.' },
      );
    }
    return {
      message: 'Password updated successfully.',
      updatedAt: new Date().toISOString(),
    };
  },

  async deleteAccount() {
    await wait(MOCK_DELAY_MS);
    await clearUserScopedStorage({ includeOnboarding: true });
    return { deleted: true };
  },

  async getSettings() {
    await wait(300);
    const saved = await settingsStorage.getSettings(null);
    return { ...DEFAULT_USER_SETTINGS, ...(saved || {}) };
  },

  async updateSettings(updates) {
    await wait(250);
    const current =
      (await settingsStorage.getSettings(null)) || DEFAULT_USER_SETTINGS;
    const next = { ...DEFAULT_USER_SETTINGS, ...current, ...updates };
    await settingsStorage.saveSettings(next);
    return next;
  },
};
