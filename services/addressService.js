import { USE_MOCKS } from '../constants/config';
import { api, getWithRetry } from './api';
import { addressMock } from './mocks/addressMock';

function normalizeAddress(addr) {
  if (!addr) return null;
  const lat = addr.coordinates?.latitude ?? addr.latitude ?? null;
  const lng = addr.coordinates?.longitude ?? addr.longitude ?? null;
  return {
    id: String(addr.id),
    label: addr.label || 'Home',
    line1: addr.line1 || '',
    line2: addr.line2 || '',
    landmark: addr.landmark || '',
    city: addr.city || '',
    pincode: String(addr.pincode || ''),
    coordinates:
      typeof lat === 'number' && typeof lng === 'number'
        ? { latitude: lat, longitude: lng }
        : null,
    isDefault: Boolean(addr.isDefault ?? addr.default),
  };
}

function toBackendAddressPayload(data) {
  return {
    label: data.label || 'Home',
    line1: String(data.line1 || '').trim(),
    line2: String(data.line2 || '').trim(),
    landmark: String(data.landmark || '').trim(),
    city: String(data.city || '').trim(),
    pincode: String(data.pincode || '').trim(),
    latitude: data.coordinates?.latitude ?? data.latitude ?? null,
    longitude: data.coordinates?.longitude ?? data.longitude ?? null,
    isDefault: Boolean(data.isDefault),
  };
}

export async function getAddresses({ signal } = {}) {
  if (USE_MOCKS) {
    return addressMock.getAddresses();
  }

  const { data } = await getWithRetry('/addresses', { signal });
  return Array.isArray(data) ? data.map(normalizeAddress) : [];
}

export async function addAddress(data) {
  if (USE_MOCKS) {
    return addressMock.addAddress(data);
  }

  const { data: created } = await api.post(
    '/addresses',
    toBackendAddressPayload(data),
  );
  return normalizeAddress(created);
}

export async function updateAddress(id, data) {
  if (USE_MOCKS) {
    return addressMock.updateAddress(id, data);
  }

  const { data: updated } = await api.put(
    `/addresses/${id}`,
    toBackendAddressPayload(data),
  );
  return normalizeAddress(updated);
}

export async function deleteAddress(id) {
  if (USE_MOCKS) {
    return addressMock.deleteAddress(id);
  }

  await api.delete(`/addresses/${id}`);
  return { deleted: true, id: String(id) };
}

export async function setDefaultAddress(id) {
  if (USE_MOCKS) {
    return addressMock.setDefaultAddress(id);
  }

  const { data } = await api.patch(`/addresses/${id}/default`);
  return normalizeAddress(data);
}

export const addressService = {
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};
