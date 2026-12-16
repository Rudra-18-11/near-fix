import { CONFIG } from '../../constants/config';
import { SAMPLE_ADDRESSES } from '../../data/addresses';
import { OFFERS } from '../../data/offers';
import { MOCK_COUPONS } from '../../data/paymentMethods';
import { PROFESSIONALS } from '../../data/professionals';
import { SERVICES } from '../../data/services';
import { generateTimeSlotsForDate } from '../../data/timeSlots';
import { getMockAddressSnapshot } from './addressMock';
import { addMockReview } from './catalogMock';

const MOCK_DELAY_MS = 400;

export const BOOKING_STATUS = {
  PENDING_PAYMENT: 'PENDING_PAYMENT',
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  PROFESSIONAL_ON_THE_WAY: 'PROFESSIONAL_ON_THE_WAY',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
};

const UPCOMING_STATUSES = new Set([
  BOOKING_STATUS.PENDING_PAYMENT,
  BOOKING_STATUS.PENDING,
  BOOKING_STATUS.CONFIRMED,
  BOOKING_STATUS.PROFESSIONAL_ON_THE_WAY,
  BOOKING_STATUS.IN_PROGRESS,
]);

let mockBookingsStore = [];

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildMockTimeline(booking) {
  const createdAt = booking.createdAt || new Date().toISOString();
  if (booking.status === BOOKING_STATUS.CANCELLED) {
    return [
      {
        status: BOOKING_STATUS.PENDING,
        title: 'Booking Created',
        description: 'Service request submitted.',
        completed: true,
        timestamp: createdAt,
      },
      {
        status: BOOKING_STATUS.CANCELLED,
        title: 'Booking Cancelled',
        description: 'Cancelled by customer.',
        completed: true,
        isCancelled: true,
        timestamp: booking.cancelledAt || createdAt,
      },
    ];
  }

  return [
    {
      status: booking.status,
      title:
        booking.status === BOOKING_STATUS.PENDING_PAYMENT
          ? 'Awaiting Payment'
          : 'Booking Confirmed',
      description: 'Mock booking status active.',
      completed: true,
      timestamp: createdAt,
    },
  ];
}

export function validateCouponSync(code, subtotal = 0) {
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

export function calculateMockPricing({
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
    couponResult = validateCouponSync(couponCode, subtotal);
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

export const bookingMock = {
  async validateCoupon(code, subtotal = 0) {
    await wait(250);
    return validateCouponSync(code, subtotal);
  },

  async getAvailableSlots(professionalId, date) {
    await wait(300);
    const baseSlots = generateTimeSlotsForDate(date, professionalId || 'any');
    return baseSlots.map((slot) => {
      const taken = mockBookingsStore.some(
        (b) =>
          b.status !== BOOKING_STATUS.CANCELLED &&
          b.date === date &&
          (b.timeSlotId === slot.id || b.timeSlot === slot.label) &&
          (!professionalId || b.professionalId === professionalId),
      );
      return taken ? { ...slot, available: false, reason: 'booked' } : slot;
    });
  },

  async createBooking(payload) {
    await wait(MOCK_DELAY_MS);
    const liveSlots = await bookingMock.getAvailableSlots(
      payload.professionalId,
      payload.date,
    );
    const matchedSlot = liveSlots.find(
      (s) => s.id === payload.timeSlotId || s.label === payload.timeSlot,
    );
    if (!matchedSlot || !matchedSlot.available) {
      const err = new Error(
        'Selected time slot is no longer available. Please choose another slot.',
      );
      err.status = 409;
      throw err;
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

    const professional = payload.professionalId
      ? PROFESSIONALS.find((p) => p.id === payload.professionalId) || null
      : PROFESSIONALS.find(
          (p) =>
            p.isAvailableToday &&
            (p.skills?.includes(service.id) ||
              p.categoryIds?.includes(service.categoryId)),
        ) || PROFESSIONALS[0];

    const addresses = getMockAddressSnapshot();
    const address =
      addresses.find((a) => a.id === payload.addressId) ||
      addresses[0] ||
      SAMPLE_ADDRESSES[0];

    const pricing = calculateMockPricing({
      servicePrice: pricingOption.price,
      visitFee: professional?.visitCharge || 0,
      couponCode: payload.couponCode,
    });

    const nowIso = new Date().toISOString();
    const initialStatus =
      payload.paymentMethod === 'cash'
        ? BOOKING_STATUS.PENDING
        : BOOKING_STATUS.PENDING_PAYMENT;

    const newBooking = {
      id: `NF-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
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
      paymentStatus: payload.paymentMethod === 'cash' ? 'PAY_AT_SERVICE' : 'PENDING',
      transactionId: null,
      couponCode: pricing.couponCode,
      pricing,
      status: initialStatus,
      startOtp: String(Math.floor(1000 + Math.random() * 9000)),
      createdAt: nowIso,
      reviewSubmitted: false,
      userReview: null,
    };
    newBooking.timeline = buildMockTimeline(newBooking);
    mockBookingsStore = [newBooking, ...mockBookingsStore];
    return newBooking;
  },

  async updateBookingAfterPayment(bookingId, { paymentStatus, paymentMethod, transactionId }) {
    await wait(250);
    let updated = null;
    mockBookingsStore = mockBookingsStore.map((item) => {
      if (item.id !== bookingId) return item;
      const nextStatus =
        paymentStatus === 'FAILED'
          ? BOOKING_STATUS.PENDING_PAYMENT
          : BOOKING_STATUS.PENDING;
      updated = {
        ...item,
        paymentMethod: paymentMethod || item.paymentMethod,
        paymentStatus,
        transactionId: transactionId || item.transactionId,
        status: nextStatus,
      };
      updated.timeline = buildMockTimeline(updated);
      return updated;
    });
    if (!updated) throw new Error('Booking not found');
    return updated;
  },

  async getBookings({ status, page = 1, pageSize = 10, query = '' } = {}) {
    await wait(MOCK_DELAY_MS);
    let list = [...mockBookingsStore];
    const normalized = String(status || '').trim().toLowerCase();

    if (normalized && normalized !== 'all') {
      if (normalized === 'upcoming') {
        list = list.filter((b) => UPCOMING_STATUSES.has(b.status));
      } else if (normalized === 'completed') {
        list = list.filter((b) => b.status === BOOKING_STATUS.COMPLETED);
      } else if (normalized === 'cancelled') {
        list = list.filter((b) => b.status === BOOKING_STATUS.CANCELLED);
      } else {
        list = list.filter((b) => String(b.status).toLowerCase() === normalized);
      }
    }

    const q = String(query || '').trim().toLowerCase();
    if (q) {
      list = list.filter(
        (b) =>
          String(b.serviceName || '').toLowerCase().includes(q) ||
          String(b.id || '').toLowerCase().includes(q) ||
          String(b.professional?.name || '').toLowerCase().includes(q),
      );
    }

    const totalItems = list.length;
    const safePageSize = Math.max(1, Number(pageSize) || 10);
    const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const start = (safePage - 1) * safePageSize;

    return {
      items: list.slice(start, start + safePageSize),
      page: safePage,
      totalPages,
      totalItems,
    };
  },

  async getBookingById(id) {
    await wait(250);
    return mockBookingsStore.find((b) => b.id === id) || null;
  },

  async cancelBooking(id) {
    await wait(MOCK_DELAY_MS);
    const target = mockBookingsStore.find((b) => b.id === id);
    if (!target) throw new Error('Booking not found.');
    if (
      target.status === BOOKING_STATUS.IN_PROGRESS ||
      target.status === BOOKING_STATUS.COMPLETED
    ) {
      throw new Error(
        'Cannot cancel a booking that is already in progress or completed.',
      );
    }

    let updated = null;
    mockBookingsStore = mockBookingsStore.map((b) => {
      if (b.id !== id) return b;
      updated = {
        ...b,
        status: BOOKING_STATUS.CANCELLED,
        cancelledAt: new Date().toISOString(),
      };
      updated.timeline = buildMockTimeline(updated);
      return updated;
    });
    return updated;
  },

  async rebook(bookingId) {
    await wait(MOCK_DELAY_MS);
    const source = mockBookingsStore.find((b) => b.id === bookingId);
    if (!source) throw new Error('Original booking could not be found.');
    const service = SERVICES.find((s) => s.id === source.serviceId);
    const pricingOption =
      service?.pricingOptions?.find((p) => p.id === source.pricingOptionId) ||
      service?.pricingOptions?.[0] ||
      null;
    const professional =
      PROFESSIONALS.find((p) => p.id === source.professionalId) ||
      source.professional ||
      null;
    const addresses = getMockAddressSnapshot();
    const address =
      addresses.find((a) => a.id === source.addressId) ||
      source.address ||
      addresses[0] ||
      null;

    return {
      service,
      pricingOption,
      professional,
      autoAssignPro: Boolean(source.autoAssignedPro && !professional),
      address,
      notes: source.notes || '',
      paymentMethod: source.paymentMethod || 'upi',
    };
  },

  async addBookingReview(bookingId, { serviceId, professionalId, userName, rating, comment }) {
    await wait(MOCK_DELAY_MS);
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
    addMockReview(cleanReview);
    mockBookingsStore = mockBookingsStore.map((b) =>
      b.id === bookingId
        ? { ...b, reviewSubmitted: true, userReview: cleanReview }
        : b,
    );
    return cleanReview;
  },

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
};
