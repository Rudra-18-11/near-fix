import { USE_MOCKS } from '../constants/config';
import { COLORS } from '../constants/theme';
import {
  clearUserScopedStorage,
  settingsStorage,
  tokenStorage,
} from '../utils/storage';
import { api, getWithRetry } from './api';
import { DEFAULT_USER_SETTINGS, userMock } from './mocks/userMock';

export { DEFAULT_USER_SETTINGS };

function normalizeUser(data) {
  if (!data) return null;
  return {
    ...data,
    id: data.id !== undefined ? String(data.id) : undefined,
    avatarColor: data.avatarColor || COLORS.primary,
  };
}

export async function getProfile({ signal } = {}) {
  if (USE_MOCKS) {
    return userMock.getProfile();
  }

  const { data } = await getWithRetry('/users/me', { signal });
  return normalizeUser(data);
}

export async function updateProfile({ name, email, phone, avatarColor }) {
  const payload = {
    ...(name !== undefined ? { name: String(name).trim() } : {}),
    ...(email !== undefined ? { email: String(email).trim().toLowerCase() } : {}),
    ...(phone !== undefined ? { phone: String(phone).trim() } : {}),
    ...(avatarColor !== undefined ? { avatarColor } : {}),
  };

  if (USE_MOCKS) {
    return userMock.updateProfile(payload);
  }

  const { data } = await api.put('/users/me', payload);
  const normalized = normalizeUser(data);
  await tokenStorage.saveSession({ user: normalized });
  return normalized;
}

export async function changePassword({ currentPassword, newPassword }) {
  if (USE_MOCKS) {
    return userMock.changePassword({ currentPassword, newPassword });
  }

  const { data } = await api.put('/users/me/password', {
    currentPassword,
    newPassword,
  });
  return data || { message: 'Password updated successfully.' };
}

export async function deleteAccount() {
  if (USE_MOCKS) {
    return userMock.deleteAccount();
  }

  const { data } = await api.delete('/users/me');
  await clearUserScopedStorage({ includeOnboarding: true });
  return data || { deleted: true };
}

// Notification & UI preferences live locally on device
export async function getSettings() {
  if (USE_MOCKS) {
    return userMock.getSettings();
  }
  const saved = await settingsStorage.getSettings(null);
  return { ...DEFAULT_USER_SETTINGS, ...(saved || {}) };
}

export async function updateSettings(updates) {
  if (USE_MOCKS) {
    return userMock.updateSettings(updates);
  }
  const current =
    (await settingsStorage.getSettings(null)) || DEFAULT_USER_SETTINGS;
  const next = { ...DEFAULT_USER_SETTINGS, ...current, ...updates };
  await settingsStorage.saveSettings(next);
  return next;
}

export const userService = {
  getProfile,
  updateProfile,
  changePassword,
  deleteAccount,
  getSettings,
  updateSettings,
};
