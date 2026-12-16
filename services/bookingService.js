import { CONFIG, isBackendConfigured } from '../constants/config';
import { SAMPLE_ADDRESSES } from '../data/addresses';
import { OFFERS } from '../data/offers';
import { MOCK_COUPONS } from '../data/paymentMethods';
import { PROFESSIONALS } from '../data/professionals';
import { SERVICES } from '../data/services';
import { generateTimeSlotsForDate } from '../data/timeSlots';
import {
  addressesStorage,
  bookingsStorage,
  reviewsStorage,
} from '../utils/storage';
import { api } from './api';

const MOCK_DELAY_MS = 450;

export const BOOKING_STATUS = {
  PENDING_PAYMENT: 'PENDING_PAYMENT',
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  PROFESSIONAL_ON_THE_WAY: 'PROFESSIONAL_ON_THE_WAY',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
};

const DEMO_FLOW_ORDER = [
  BOOKING_STATUS.PENDING,
  BOOKING_STATUS.CONFIRMED,
  BOOKING_STATUS.PROFESSIONAL_ON_THE_WAY,
  BOOKING_STATUS.IN_PROGRESS,
  BOOKING_STATUS.COMPLETED,
];

// Elapsed milliseconds from placement for smooth restart-safe demo progression
const DEMO_THRESHOLDS_MS = {
  [BOOKING_STATUS.PENDING]: 0,
  [BOOKING_STATUS.CONFIRMED]: 4000,
  [BOOKING_STATUS.PROFESSIONAL_ON_THE_WAY]: 14000,
  [BOOKING_STATUS.IN_PROGRESS]: 24000,
  [BOOKING_STATUS.COMPLETED]: 36000,
};

const STAGE_META = {
  [BOOKING_STATUS.PENDING]: {
    title: 'Request Received',
    description: 'Verifying slot and notifying nearby verified professionals.',
  },
  [BOOKING_STATUS.CONFIRMED]: {
    title: 'Booking Confirmed',
    description: 'Your professional and 1-hour service slot are confirmed.',
  },
  [BOOKING_STATUS.PROFESSIONAL_ON_THE_WAY]: {
    title: 'Professional On the Way',
    description: 'Your technician has started travelling to your location.',
  },
  [BOOKING_STATUS.IN_PROGRESS]: {
    title: 'Service In Progress',
    description: 'Work is currently underway at your doorstep.',
  },
  [BOOKING_STATUS.COMPLETED]: {
    title: 'Service Completed',
    description: 'Job completed! Covered by NearFix 30-day service warranty.',
  },
};

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildTimeline(booking) {
  const status = booking.status;
  const proName = booking.professional?.name;

  if (status === BOOKING_STATUS.CANCELLED) {
    return [
      {
        status: BOOKING_STATUS.PENDING,
        title: 'Booking Created',
        description: 'Service request submitted.',
        completed: true,
        timestamp: booking.createdAt,
      },
      {
        status: BOOKING_STATUS.CANCELLED,
        title: 'Booking Cancelled',
        description:
          booking.paymentStatus === 'PAID'
            ? 'Cancelled by customer. Refund initiated (3-5 business days).'
            : 'Cancelled by customer.',
        completed: true,
        isCancelled: true,
        timestamp: booking.cancelledAt || new Date().toISOString(),
      },
    ];
  }

  if (status === BOOKING_STATUS.PENDING_PAYMENT) {
    return [
      {
        status: BOOKING_STATUS.PENDING_PAYMENT,
        title: 'Awaiting Payment',
        description: 'Complete payment to confirm your slot and dispatch a pro.',
        completed: true,
        timestamp: booking.createdAt,
      },
      ...DEMO_FLOW_ORDER.slice(1).map((step) => ({
        status: step,
        title: STAGE_META[step].title,
        description: STAGE_META[step].description,
        completed: false,
        timestamp: null,
      })),
    ];
  }

  const currentIdx = DEMO_FLOW_ORDER.indexOf(status);
  const startMs = new Date(booking.demoStartAt || booking.createdAt).getTime();

  return DEMO_FLOW_ORDER.map((step, idx) => {
    const completed = currentIdx >= idx;
    const savedTs = booking.stageTimestamps?.[step];
    const computedTs =
      completed && !savedTs
        ? new Date(startMs + (DEMO_THRESHOLDS_MS[step] || 0)).toISOString()
        : savedTs || null;

    let description = STAGE_META[step].description;
    if (step === BOOKING_STATUS.CONFIRMED && proName) {
      description = `${proName} is confirmed for ${booking.timeSlot}.`;
    } else if (step === BOOKING_STATUS.PROFESSIONAL_ON_THE_WAY && proName) {
      description = `${proName} is on the way with tools & spare kit.`;
    }

    return {
      status: step,
      title: STAGE_META[step].title,
      description,
      completed,
      timestamp: computedTs,
    };
  });
}

function advanceDemoBooking(booking, nowMs = Date.now()) {
  if (!booking) return booking;
  if (
    booking.status === BOOKING_STATUS.CANCELLED ||
    booking.status === BOOKING_STATUS.COMPLETED ||
    booking.status === BOOKING_STATUS.PENDING_PAYMENT
  ) {
    return {
      ...booking,
      timeline: buildTimeline(booking),
    };
  }

  const startMs = new Date(booking.demoStartAt || booking.createdAt).getTime();
  const elapsed = Math.max(0, nowMs - startMs);

  let nextStatus = BOOKING_STATUS.PENDING;
  for (const step of DEMO_FLOW_ORDER) {
    if (elapsed >= DEMO_THRESHOLDS_MS[step]) {
      nextStatus = step;
    }
  }

  const currentIdx = DEMO_FLOW_ORDER.indexOf(booking.status);
  const nextIdx = DEMO_FLOW_ORDER.indexOf(nextStatus);
  const resolvedStatus = nextIdx > currentIdx ? nextStatus : booking.status;

  const updatedTimestamps = { ...(booking.stageTimestamps || {}) };
  for (const step of DEMO_FLOW_ORDER) {
    if (DEMO_FLOW_ORDER.indexOf(step) <= DEMO_FLOW_ORDER.indexOf(resolvedStatus)) {
      if (!updatedTimestamps[step]) {
        updatedTimestamps[step] = new Date(
          startMs + (DEMO_THRESHOLDS_MS[step] || 0),
        ).toISOString();
      }
    }
  }

  const enriched = {
    ...booking,
    status: resolvedStatus,
    stageTimestamps: updatedTimestamps,
  };
  return {
    ...enriched,
    timeline: buildTimeline(enriched),
  };
}

async function syncAllStoredBookings() {
  const stored = await bookingsStorage.getBookings();
  const nowMs = Date.now();
  let changed = false;

  const synced = stored.map((item) => {
    const next = advanceDemoBooking(item, nowMs);
    if (next.status !== item.status) {
      changed = true;
    }
    return next;
  });

  if (changed) {
    await bookingsStorage.saveBookings(synced);
  }
  return synced;
}

export function validateCoupon(code, subtotal = 0) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) {
    return { valid: false, message: 'Enter a promo code to apply.' };
  }

  const coupon = MOCK_COUPONS.find((c) => c.code === normalized);
  if (!coupon) {
    return {
      valid: false,
      message: 'Invalid coupon code. Try NEARFIX50 or WELCOME10.',
    };
  }

  if (coupon.expired) {
    return { valid: false, message: `${coupon.code} has expired.` };
  }

  if (subtotal < (coupon.minOrder || 0)) {
    return {
      valid: false,
      message: `Minimum order of ₹${coupon.minOrder} required for ${coupon.code}.`,
    };
  }

  const rawDiscount =
    coupon.type === 'flat'
      ? coupon.value
      : Math.round((subtotal * coupon.value) / 100);
  const discount = Math.min(
    coupon.maxDiscount ? Math.min(rawDiscount, coupon.maxDiscount) : rawDiscount,
    subtotal,
  );

  return {
    valid: true,
    code: coupon.code,
    discount,
    description: coupon.description,
    message: `${coupon.code} applied! You save ₹${discount}.`,
  };
}

export function calculateBookingPricing({
  servicePrice = 0,
  visitFee = 0,
  couponCode = '',
} = {}) {
  const serviceCharge = Math.max(0, Number(servicePrice) || 0);
  const visitCharge = Math.max(0, Number(visitFee) || 0);
  const subtotal = serviceCharge + visitCharge;

  let discount = 0;
  let couponResult = null;
  if (couponCode) {
    couponResult = validateCoupon(couponCode, subtotal);
    if (couponResult.valid) {
      discount = couponResult.discount;
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const gstAmount = Math.round(discountedSubtotal * CONFIG.GST_RATE);
  const total = Math.max(0, discountedSubtotal + gstAmount);

  return {
    serviceCharge,
    visitFee: visitCharge,
    subtotal,
    discount,
    gstAmount,
    total,
    couponCode: couponResult?.valid ? couponResult.code : null,
    couponResult,
  };
}

export async function getAvailableSlots(professionalId, date) {
  if (isBackendConfigured) {
    const { data } = await api.get('/api/bookings/slots', {
      params: { professionalId: professionalId || undefined, date },
    });
    return Array.isArray(data) ? data : [];
  }

  await wait(320);
  const existingBookings = await bookingsStorage.getBookings();
  const baseSlots = generateTimeSlotsForDate(date, professionalId || 'any');

  return baseSlots.map((slot) => {
    const takenByBooking = existingBookings.some(
      (b) =>
        b.status !== BOOKING_STATUS.CANCELLED &&
        b.date === date &&
        (b.timeSlotId === slot.id || b.timeSlot === slot.label) &&
        (!professionalId || b.professionalId === professionalId),
    );
    if (takenByBooking) {
      return { ...slot, available: false, reason: 'booked' };
    }
    return slot;
  });
}

export async function createBooking(payload) {
  if (isBackendConfigured) {
    const { data } = await api.post('/api/bookings', payload);
    return data;
  }

  await wait(MOCK_DELAY_MS);

  // Re-validate slot availability at confirm time
  const liveSlots = await getAvailableSlots(payload.professionalId, payload.date);
  const matchedSlot = liveSlots.find(
    (s) => s.id === payload.timeSlotId || s.label === payload.timeSlot,
  );
  if (!matchedSlot || !matchedSlot.available) {
    throw new Error(
      'Selected time slot is no longer available. Please choose another slot.',
    );
  }

  const service = SERVICES.find((s) => s.id === payload.serviceId);
  if (!service) {
    throw new Error('Selected service could not be found.');
  }

  const pricingOption =
    service.pricingOptions?.find((p) => p.id === payload.pricingOptionId) ||
    service.pricingOptions?.[0] || {
      id: 'standard',
      label: service.name,
      price: service.startingPrice,
      duration: service.duration,
    };

  let professional = null;
  if (payload.professionalId) {
    professional =
      PROFESSIONALS.find((p) => p.id === payload.professionalId) || null;
  } else {
    // Auto-assign highest rated available pro for this service/category
    professional =
      PROFESSIONALS.find(
        (p) =>
          p.isAvailableToday &&
          (p.skills?.includes(service.id) ||
            p.categoryIds?.includes(service.categoryId)),
      ) ||
      PROFESSIONALS.find(
        (p) =>
          p.skills?.includes(service.id) ||
          p.categoryIds?.includes(service.categoryId),
      ) ||
      PROFESSIONALS[0];
  }

  const storedAddresses = await addressesStorage.getAddresses(SAMPLE_ADDRESSES);
  const address =
    storedAddresses.find((a) => a.id === payload.addressId) ||
    storedAddresses[0] ||
    SAMPLE_ADDRESSES[0];

  const pricing = calculateBookingPricing({
    servicePrice: pricingOption.price,
    visitFee: professional?.visitCharge || 0,
    couponCode: payload.couponCode,
  });

  const nowIso = new Date().toISOString();
  const isCash = payload.paymentMethod === 'cash';
  const initialStatus = payload.awaitingPayment
    ? BOOKING_STATUS.PENDING_PAYMENT
    : BOOKING_STATUS.PENDING;

  const newBooking = {
    id: `NF${Date.now().toString().slice(-6)}`,
    serviceId: service.id,
    serviceName: service.name,
    serviceCategoryId: service.categoryId,
    pricingOptionId: pricingOption.id,
    pricingOptionLabel: pricingOption.label,
    duration: pricingOption.duration || service.duration,
    professionalId: professional?.id || null,
    professional,
    autoAssignedPro: !payload.professionalId,
    date: payload.date,
    dateLabel: payload.dateLabel || payload.date,
    timeSlotId: matchedSlot.id,
    timeSlot: matchedSlot.label,
    addressId: address.id,
    address,
    notes: String(payload.notes || '').trim(),
    paymentMethod: payload.paymentMethod || 'upi',
    paymentStatus: isCash ? 'PAY_AT_SERVICE' : 'PENDING',
    transactionId: null,
    couponCode: pricing.couponCode,
    pricing,
    status: initialStatus,
    startOtp: String(Math.floor(1000 + Math.random() * 9000)),
    createdAt: nowIso,
    demoStartAt: nowIso,
    stageTimestamps: {
      [initialStatus]: nowIso,
    },
    reviewSubmitted: false,
    userReview: null,
  };

  const bookings = await bookingsStorage.getBookings();
  const updated = [advanceDemoBooking(newBooking), ...bookings];
  await bookingsStorage.saveBookings(updated);
  return updated[0];
}

export async function updateBookingAfterPayment(
  bookingId,
  { paymentStatus, paymentMethod, transactionId },
) {
  if (isBackendConfigured) {
    const { data } = await api.patch(`/api/bookings/${bookingId}/payment`, {
      paymentStatus,
      paymentMethod,
      transactionId,
    });
    return data;
  }

  await wait(250);
  const bookings = await bookingsStorage.getBookings();
  const nowIso = new Date().toISOString();
  let updatedBooking = null;

  const nextList = bookings.map((item) => {
    if (item.id !== bookingId) return item;
    const nextStatus =
      paymentStatus === 'FAILED'
        ? BOOKING_STATUS.PENDING_PAYMENT
        : BOOKING_STATUS.PENDING;
    updatedBooking = advanceDemoBooking({
      ...item,
      paymentMethod: paymentMethod || item.paymentMethod,
      paymentStatus,
      transactionId: transactionId || item.transactionId,
      status: nextStatus,
      demoStartAt: paymentStatus === 'FAILED' ? item.demoStartAt : nowIso,
      stageTimestamps: {
        ...item.stageTimestamps,
        [nextStatus]: nowIso,
      },
    });
    return updatedBooking;
  });

  if (!updatedBooking) {
    throw new Error('Booking not found');
  }

  await bookingsStorage.saveBookings(nextList);
  return updatedBooking;
}

export async function getBookings({ status } = {}) {
  if (isBackendConfigured) {
    const { data } = await api.get('/api/bookings', {
      params: { status: status || undefined },
    });
    return Array.isArray(data) ? data : [];
  }

  await wait(MOCK_DELAY_MS);
  const synced = await syncAllStoredBookings();
  if (!status) return synced;
  return synced.filter((b) => b.status === status);
}

export async function getBookingById(id) {
  if (isBackendConfigured) {
    const { data } = await api.get(`/api/bookings/${id}`);
    return data || null;
  }

  await wait(300);
  const synced = await syncAllStoredBookings();
  return synced.find((b) => b.id === id) || null;
}

export async function cancelBooking(id) {
  if (isBackendConfigured) {
    const { data } = await api.patch(`/api/bookings/${id}/cancel`);
    return data;
  }

  await wait(MOCK_DELAY_MS);
  const synced = await syncAllStoredBookings();
  const target = synced.find((b) => b.id === id);

  if (!target) {
    throw new Error('Booking not found.');
  }
  if (
    target.status === BOOKING_STATUS.IN_PROGRESS ||
    target.status === BOOKING_STATUS.COMPLETED
  ) {
    throw new Error('Cannot cancel a booking that is already in progress or completed.');
  }
  if (target.status === BOOKING_STATUS.CANCELLED) {
    return target;
  }

  const cancelledAt = new Date().toISOString();
  let updatedBooking = null;
  const nextList = synced.map((b) => {
    if (b.id !== id) return b;
    updatedBooking = advanceDemoBooking({
      ...b,
      status: BOOKING_STATUS.CANCELLED,
      cancelledAt,
    });
    return updatedBooking;
  });

  await bookingsStorage.saveBookings(nextList);
  return updatedBooking;
}

export async function addBookingReview(
  bookingId,
  { serviceId, professionalId, userName, rating, comment },
) {
  const cleanReview = {
    id: `rev-${Date.now().toString(36)}`,
    bookingId,
    serviceId,
    professionalId,
    userName: userName || 'NearFix Customer',
    rating: Number(rating) || 5,
    comment: String(comment || '').trim(),
    createdAt: 'Just now',
  };

  if (isBackendConfigured) {
    const { data } = await api.post(`/api/bookings/${bookingId}/review`, cleanReview);
    return data;
  }

  await wait(MOCK_DELAY_MS);
  await reviewsStorage.addReview(cleanReview);

  const bookings = await bookingsStorage.getBookings();
  const nextList = bookings.map((b) =>
    b.id === bookingId
      ? { ...b, reviewSubmitted: true, userReview: cleanReview }
      : b,
  );
  await bookingsStorage.saveBookings(nextList);

  return cleanReview;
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
  // Legacy Phase 1 helpers preserved for compatibility with older screens
  calculatePricing(items, promoCode) {
    const subtotal = items.reduce(
      (sum, item) => sum + item.service.price * item.quantity,
      0,
    );
    const convenienceFee = subtotal > 0 ? CONFIG.CONVENIENCE_FEE : 0;
    const gstAmount = Math.round(subtotal * CONFIG.GST_RATE);
    let discount = 0;
    if (promoCode) {
      const offer = OFFERS.find((o) => o.code === promoCode.trim().toUpperCase());
      if (offer) {
        discount = Math.min(
          Math.round((subtotal * offer.discountPercent) / 100),
          offer.maxDiscount,
        );
      }
    }
    const total = Math.max(0, subtotal + convenienceFee + gstAmount - discount);
    return { subtotal, convenienceFee, gstAmount, discount, total };
  },
  async getMyBookings() {
    if (!isBackendConfigured) return null;
    return getBookings();
  },
};
