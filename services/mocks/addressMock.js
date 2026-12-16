import { SAMPLE_ADDRESSES } from '../../data/addresses';

const MOCK_DELAY_MS = 350;
let mockAddressStore = [...SAMPLE_ADDRESSES];

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getMockAddressSnapshot() {
  return [...mockAddressStore];
}

export const addressMock = {
  async getAddresses() {
    await wait(MOCK_DELAY_MS);
    return [...mockAddressStore];
  },

  async addAddress(data) {
    await wait(MOCK_DELAY_MS);
    const makeDefault = Boolean(data.isDefault) || mockAddressStore.length === 0;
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
      ? mockAddressStore.map((a) => ({ ...a, isDefault: false }))
      : mockAddressStore;
    mockAddressStore = [newItem, ...normalized];
    return newItem;
  },

  async updateAddress(id, data) {
    await wait(MOCK_DELAY_MS);
    let updatedItem = null;
    mockAddressStore = mockAddressStore.map((item) => {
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
    return updatedItem;
  },

  async deleteAddress(id) {
    await wait(MOCK_DELAY_MS);
    const remaining = mockAddressStore.filter((item) => item.id !== id);
    if (remaining.length > 0 && !remaining.some((item) => item.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    mockAddressStore = remaining;
    return { deleted: true, id };
  },

  async setDefaultAddress(id) {
    await wait(MOCK_DELAY_MS);
    mockAddressStore = mockAddressStore.map((item) => ({
      ...item,
      isDefault: item.id === id,
    }));
    return mockAddressStore.find((item) => item.id === id) || null;
  },
};
