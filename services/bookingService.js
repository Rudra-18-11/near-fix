import { CONFIG, USE_MOCKS } from '../constants/config';
import { api, getWithRetry } from './api';
import {
  BOOKING_STATUS,
  bookingMock,
  calculateMockPricing,
} from './mocks/bookingMock';
import { getServiceById } from './serviceCatalog';

export { BOOKING_STATUS };

function toIdParam(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isInteger(num) && String(num) === String(value).trim()
    ? num
    : value;
}

function normalizeTimelineItem(item) {
  const status = item.status || BOOKING_STATUS.PENDING;
  const labels = {
    PENDING_PAYMENT: 'Awaiting Payment',
    PENDING: 'Request Received',
    CONFIRMED: 'Booking Confirmed',
    PROFESSIONAL_ON_THE_WAY: 'Professional On the Way',
    IN_PROGRESS: 'Service In Progress',
    COMPLETED: 'Service Completed',
    CANCELLED: 'Booking Cancelled',
  };

  return {
    status,
    title: item.title || labels[status] || status,
    description: item.description || '',
    completed: item.completed !== undefined ? Boolean(item.completed) : Boolean(item.at || item.timestamp),
    isCancelled: status === BOOKING_STATUS.CANCELLED,
    timestamp: item.timestamp || item.at || null,
  };
}

function normalizeBooking(b) {
  if (!b) return null;

  const subtotal = Number(b.pricing?.subtotal ?? b.subtotal ?? 0);
  const visitFee = Number(b.pricing?.visitFee ?? b.visitFee ?? 0);
  const discount = Number(b.pricing?.discount ?? b.discount ?? 0);
  const gstAmount = Number(b.pricing?.gstAmount ?? b.pricing?.tax ?? b.tax ?? 0);
  const total = Number(b.pricing?.total ?? b.total ?? 0);
  const serviceCharge = Number(
    b.pricing?.serviceCharge ?? Math.max(0, subtotal - visitFee),
  );

  const pro = b.professional || b.pro || null;
  const normalizedPro = pro
    ? {
        ...pro,
        id: String(pro.id),
        avatarInitials:
          pro.avatarInitials ||
          String(pro.name || 'NF')
            .split(/\s+/)
            .slice(0, 2)
            .map((p) => p[0])
            .join('')
            .toUpperCase(),
      }
    : null;

  const rawHistory = b.timeline || b.statusHistory || b.history || [];

  return {
    ...b,
    id: String(b.id),
    publicCode: b.publicCode || b.bookingCode || String(b.id),
    serviceId: b.serviceId !== undefined ? String(b.serviceId) : String(b.service?.id || ''),
    serviceName: b.serviceName || b.service?.name || 'Home Service',
    pricingOptionId: b.pricingOptionId ? String(b.pricingOptionId) : undefined,
    pricingOptionLabel: b.pricingOptionLabel || b.pricingOption?.label || '',
    professionalId: normalizedPro?.id || (b.professionalId ? String(b.professionalId) : null),
    professional: normalizedPro,
    date: b.date || b.scheduledDate || '',
    dateLabel: b.dateLabel || b.scheduledDate || b.date || '',
    timeSlot: b.timeSlot || '',
    addressId: b.addressId ? String(b.addressId) : b.address?.id ? String(b.address.id) : undefined,
    address: b.address || null,
    pricing: {
      serviceCharge,
      visitFee,
      subtotal,
      discount,
      gstAmount,
      tax: gstAmount,
      total,
      couponCode: b.couponCode || null,
    },
    timeline: Array.isArray(rawHistory) ? rawHistory.map(normalizeTimelineItem) : [],
    reviewSubmitted: Boolean(b.reviewSubmitted || b.userReview),
  };
}

export function calculateBookingPricing(params) {
  return calculateMockPricing(params);
}

export async function validateCoupon(code, subtotal = 0) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) {
    return { valid: false, message: 'Enter a promo code to apply.' };
  }

  if (USE_MOCKS) {
    return bookingMock.validateCoupon(normalized, subtotal);
  }

  try {
    const { data } = await api.post('/coupons/validate', {
      code: normalized,
      subtotal,
    });
    const discount = Number(data?.discount ?? 0);
    const discountedSubtotal = Math.max(0, Number(subtotal) - discount);
    const gstAmount =
      data?.gstAmount ?? data?.tax ?? Math.round(discountedSubtotal * CONFIG.GST_RATE);
    const total = data?.total ?? Math.max(0, discountedSubtotal + gstAmount);

    return {
      valid: data?.valid !== undefined ? Boolean(data.valid) : true,
      code: data?.code || normalized,
      discount,
      gstAmount: Number(gstAmount),
      total: Number(total),
      message:
        data?.message || `${normalized} applied! You save ₹${discount}.`,
    };
  } catch (err) {
    if (err?.status >= 400 && err?.status < 500) {
      return {
        valid: false,
        message: err.message || 'Invalid or expired coupon code.',
      };
    }
    throw err;
  }
}

export async function getAvailableSlots(professionalId, date, { signal } = {}) {
  if (USE_MOCKS) {
    return bookingMock.getAvailableSlots(professionalId, date);
  }

  const { data } = await getWithRetry('/bookings/slots', {
    params: {
      professionalId: toIdParam(professionalId) || undefined,
      date,
    },
    signal,
  });

  if (!Array.isArray(data)) return [];
  return data.map((slot, idx) => {
    if (typeof slot === 'string') {
      return {
        id: `${date}_${idx}`,
        label: slot,
        period: idx < 3 ? 'Morning' : idx < 7 ? 'Afternoon' : 'Evening',
        available: true,
      };
    }
    return {
      id: String(slot.id ?? `${date}_${idx}`),
      label: slot.label || slot.timeSlot || '',
      period: slot.period || 'Morning',
      available: slot.available !== undefined ? Boolean(slot.available) : true,
      reason: slot.reason || null,
    };
  });
}

export async function createBooking(payload) {
  if (USE_MOCKS) {
    return bookingMock.createBooking(payload);
  }

  const requestBody = {
    serviceId: toIdParam(payload.serviceId),
    pricingOptionId: toIdParam(payload.pricingOptionId),
    professionalId: toIdParam(payload.professionalId),
    date: payload.date,
    timeSlot: payload.timeSlot,
    addressId: toIdParam(payload.addressId),
    notes: String(payload.notes || '').trim(),
    paymentMethod: payload.paymentMethod || 'upi',
    couponCode: payload.couponCode ? String(payload.couponCode).trim().toUpperCase() : null,
  };

  const { data } = await api.post('/bookings', requestBody);
  return normalizeBooking(data);
}

export async function updateBookingAfterPayment(bookingId, mockUpdates) {
  if (USE_MOCKS) {
    return bookingMock.updateBookingAfterPayment(bookingId, mockUpdates);
  }

  return getBookingById(bookingId);
}

export async function getBookings({
  status,
  page = 1,
  pageSize = 10,
  query = '',
  signal,
} = {}) {
  if (USE_MOCKS) {
    return bookingMock.getBookings({ status, page, pageSize, query });
  }

  const { data } = await getWithRetry('/bookings', {
    params: {
      status:
        status && status !== 'all' ? String(status).trim().toUpperCase() : undefined,
      page,
      pageSize,
      query: query?.trim() || undefined,
    },
    signal,
  });

  if (Array.isArray(data)) {
    const mapped = data.map(normalizeBooking);
    return { items: mapped, page: 1, totalPages: 1, totalItems: mapped.length };
  }

  const items = Array.isArray(data?.items) ? data.items.map(normalizeBooking) : [];
  return {
    items,
    page: data?.page ?? page,
    totalPages: data?.totalPages ?? 1,
    totalItems: data?.totalItems ?? data?.totalElements ?? items.length,
  };
}

export async function getBookingById(id, { signal } = {}) {
  if (USE_MOCKS) {
    return bookingMock.getBookingById(id);
  }

  try {
    const { data } = await getWithRetry(`/bookings/${id}`, { signal });
    return normalizeBooking(data);
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function cancelBooking(id) {
  if (USE_MOCKS) {
    return bookingMock.cancelBooking(id);
  }

  const { data } = await api.patch(`/bookings/${id}/cancel`);
  return normalizeBooking(data);
}

export async function rebook(bookingId) {
  if (USE_MOCKS) {
    return bookingMock.rebook(bookingId);
  }

  const { data } = await api.post(`/bookings/${bookingId}/rebook-draft`);
  let service = data?.service || null;
  if (!service && data?.serviceId) {
    service = await getServiceById(data.serviceId);
  }
  const pricingOption =
    data?.pricingOption ||
    service?.pricingOptions?.find((p) => String(p.id) === String(data?.pricingOptionId)) ||
    service?.pricingOptions?.[0] ||
    null;

  return {
    service,
    pricingOption,
    professional: data?.professional || null,
    autoAssignPro: Boolean(data?.autoAssignPro ?? !data?.professional),
    address: data?.address || null,
    notes: data?.notes || '',
    paymentMethod: data?.paymentMethod || 'upi',
  };
}

export async function addBookingReview(
  bookingId,
  { serviceId, professionalId, userName, rating, comment },
) {
  if (USE_MOCKS) {
    return bookingMock.addBookingReview(bookingId, {
      serviceId,
      professionalId,
      userName,
      rating,
      comment,
    });
  }

  const { data } = await api.post(`/bookings/${bookingId}/review`, {
    rating: Number(rating) || 5,
    comment: String(comment || '').trim(),
  });
  return data;
}

export const bookingService = {
  BOOKING_STATUS,
  validateCoupon,
  calculateBookingPricing,
  getAvailableSlots,
  createBooking,
  updateBookingAfterPayment,
  getBookings,
  getBookingById,
  cancelBooking,
  addBookingReview,
  rebook,
  calculatePricing: bookingMock.calculatePricing,
};
