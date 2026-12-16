import { isBackendConfigured } from '../constants/config';
import { SAMPLE_ADDRESSES } from '../data/addresses';
import { addressesStorage } from '../utils/storage';
import { api } from './api';

const MOCK_DELAY_MS = 400;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadStoredAddresses() {
  const saved = await addressesStorage.getAddresses(null);
  if (Array.isArray(saved)) {
    return saved;
  }
  await addressesStorage.saveAddresses(SAMPLE_ADDRESSES);
  return [...SAMPLE_ADDRESSES];
}

export async function getAddresses() {
  if (isBackendConfigured) {
    const { data } = await api.get('/api/addresses');
    return Array.isArray(data) ? data : [];
  }

  await wait(MOCK_DELAY_MS);
  return loadStoredAddresses();
}

export async function addAddress(data) {
  if (isBackendConfigured) {
    const { data: created } = await api.post('/api/addresses', data);
    return created;
  }

  await wait(MOCK_DELAY_MS);
  const current = await loadStoredAddresses();
  const makeDefault = Boolean(data.isDefault) || current.length === 0;
  const newItem = {
    id: `addr-${Date.now().toString(36)}`,
    label: data.label || 'Home',
    line1: String(data.line1 || '').trim(),
    line2: String(data.line2 || '').trim(),
    landmark: String(data.landmark || '').trim(),
    city: String(data.city || '').trim(),
    pincode: String(data.pincode || '').trim(),
    coordinates: data.coordinates || null,
    isDefault: makeDefault,
  };

  const normalized = makeDefault
    ? current.map((a) => ({ ...a, isDefault: false }))
    : current;
  const updated = [newItem, ...normalized];
  await addressesStorage.saveAddresses(updated);
  return newItem;
}

export async function updateAddress(id, data) {
  if (isBackendConfigured) {
    const { data: updated } = await api.put(`/api/addresses/${id}`, data);
    return updated;
  }

  await wait(MOCK_DELAY_MS);
  const current = await loadStoredAddresses();
  let updatedItem = null;

  const updatedList = current.map((item) => {
    if (item.id !== id) {
      return data.isDefault ? { ...item, isDefault: false } : item;
    }
    updatedItem = {
      ...item,
      ...data,
      id: item.id,
      line1: String(data.line1 ?? item.line1).trim(),
      line2: String(data.line2 ?? item.line2).trim(),
      landmark: String(data.landmark ?? item.landmark ?? '').trim(),
      city: String(data.city ?? item.city).trim(),
      pincode: String(data.pincode ?? item.pincode).trim(),
    };
    return updatedItem;
  });

  if (!updatedItem) {
    throw new Error('Address not found');
  }

  await addressesStorage.saveAddresses(updatedList);
  return updatedItem;
}

export async function deleteAddress(id) {
  if (isBackendConfigured) {
    await api.delete(`/api/addresses/${id}`);
    return { deleted: true, id };
  }

  await wait(MOCK_DELAY_MS);
  const current = await loadStoredAddresses();
  const remaining = current.filter((item) => item.id !== id);
  if (remaining.length > 0 && !remaining.some((item) => item.isDefault)) {
    remaining[0] = { ...remaining[0], isDefault: true };
  }
  await addressesStorage.saveAddresses(remaining);
  return { deleted: true, id };
}

export async function setDefaultAddress(id) {
  if (isBackendConfigured) {
    const { data } = await api.put(`/api/addresses/${id}/default`);
    return data;
  }

  await wait(MOCK_DELAY_MS);
  const current = await loadStoredAddresses();
  const updated = current.map((item) => ({
    ...item,
    isDefault: item.id === id,
  }));
  await addressesStorage.saveAddresses(updated);
  return updated.find((item) => item.id === id) || null;
}

export const addressService = {
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};
