import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { isBackendConfigured } from '../constants/config';
import { SAMPLE_ADDRESSES } from '../data/addresses';
import { addressService } from '../services/addressService';
import { bookingService } from '../services/bookingService';
import { serviceCatalog } from '../services/serviceCatalog';
import { getJsonItem, setJsonItem, STORAGE_KEYS } from '../utils/storage';
import { useAuthContext } from './AuthContext';
import { useLocationContext } from './LocationContext';

const EMPTY_DRAFT = {
  service: null,
  pricingOption: null,
  professional: null,
  autoAssignPro: false,
  date: null,
  dateLabel: '',
  timeSlotId: null,
  timeSlot: '',
  address: null,
  notes: '',
  couponCode: '',
  paymentMethod: 'upi',
  activeBookingId: null,
};

export const BookingContext = createContext(undefined);

export function BookingProvider({ children }) {
  const { user, isAuthenticated } = useAuthContext();
  const { location, isLocating, refreshLocation, selectLocation } =
    useLocationContext();

  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [addresses, setAddresses] = useState(SAMPLE_ADDRESSES);
  const [selectedAddressId, setSelectedAddressId] = useState(
    SAMPLE_ADDRESSES[0].id,
  );
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(true);

  const [bookings, setBookings] = useState([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(true);

  const [nearbyPros, setNearbyPros] = useState([]);
  const [isLoadingPros, setIsLoadingPros] = useState(true);
  const [cart, setCart] = useState([]);

  const refreshBookings = useCallback(async () => {
    const list = await bookingService.getBookings();
    setBookings(Array.isArray(list) ? list : []);
    return list;
  }, []);

  const refreshAddresses = useCallback(async () => {
    const list = await addressService.getAddresses();
    setAddresses(list);
    const defaultItem = list.find((a) => a.isDefault) || list[0] || null;
    if (defaultItem) {
      setSelectedAddressId((prev) =>
        list.some((a) => a.id === prev) ? prev : defaultItem.id,
      );
    }
    return list;
  }, []);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const [savedCart, loadedBookings, loadedAddresses] = await Promise.all([
          getJsonItem(STORAGE_KEYS.CART, []),
          bookingService.getBookings(),
          addressService.getAddresses(),
        ]);

        if (!active) return;

        if (Array.isArray(savedCart)) {
          setCart(savedCart);
        }
        setBookings(Array.isArray(loadedBookings) ? loadedBookings : []);
        setAddresses(Array.isArray(loadedAddresses) ? loadedAddresses : []);

        const def =
          loadedAddresses?.find((a) => a.isDefault) ||
          loadedAddresses?.[0] ||
          null;
        if (def) {
          setSelectedAddressId(def.id);
        }
      } finally {
        if (active) {
          setIsLoadingAddresses(false);
          setIsLoadingBookings(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const refreshPros = useCallback(
    async (coordsOverride) => {
      try {
        const coords = coordsOverride || location?.coordinates;
        const pros = await serviceCatalog.getNearbyProfessionals({
          lat: coords?.latitude,
          lng: coords?.longitude,
        });
        setNearbyPros(pros);
      } finally {
        setIsLoadingPros(false);
      }
    },
    [location],
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const coords = location?.coordinates;
        const pros = await serviceCatalog.getNearbyProfessionals({
          lat: coords?.latitude,
          lng: coords?.longitude,
        });
        if (active) setNearbyPros(pros);
      } finally {
        if (active) setIsLoadingPros(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [location]);

  // Draft management
  const initBookingDraft = useCallback(
    ({ service, pricingOption, professional = null }) => {
      const defAddr =
        addresses.find((a) => a.id === selectedAddressId) ||
        addresses.find((a) => a.isDefault) ||
        addresses[0] ||
        null;

      setDraft({
        ...EMPTY_DRAFT,
        service,
        pricingOption: pricingOption || service?.pricingOptions?.[0] || null,
        professional,
        autoAssignPro: false,
        address: defAddr,
        paymentMethod: 'upi',
      });
    },
    [addresses, selectedAddressId],
  );

  const updateDraft = useCallback((updates) => {
    setDraft((prev) => ({ ...prev, ...updates }));
  }, []);

  const resetDraft = useCallback(() => {
    setDraft(EMPTY_DRAFT);
  }, []);

  // Address actions
  const selectAddress = useCallback((addressId) => {
    setSelectedAddressId(addressId);
  }, []);

  const addAddress = useCallback(async (data) => {
    const created = await addressService.addAddress(data);
    const list = await addressService.getAddresses();
    setAddresses(list);
    setSelectedAddressId(created.id);
    setDraft((prev) => ({ ...prev, address: created }));
    return created;
  }, []);

  const updateAddress = useCallback(async (id, data) => {
    const updated = await addressService.updateAddress(id, data);
    const list = await addressService.getAddresses();
    setAddresses(list);
    setDraft((prev) =>
      prev.address?.id === id ? { ...prev, address: updated } : prev,
    );
    return updated;
  }, []);

  const deleteAddress = useCallback(async (id) => {
    await addressService.deleteAddress(id);
    const list = await addressService.getAddresses();
    setAddresses(list);
    const fallback = list.find((a) => a.isDefault) || list[0] || null;
    setSelectedAddressId(fallback?.id || null);
    setDraft((prev) =>
      prev.address?.id === id ? { ...prev, address: fallback } : prev,
    );
  }, []);

  const setDefaultAddress = useCallback(async (id) => {
    await addressService.setDefaultAddress(id);
    const list = await addressService.getAddresses();
    setAddresses(list);
    setSelectedAddressId(id);
  }, []);

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) || addresses[0] || null,
    [addresses, selectedAddressId],
  );

  // Booking state helpers
  const upsertBookingState = useCallback((booking) => {
    if (!booking) return;
    setBookings((prev) => {
      const exists = prev.some((b) => b.id === booking.id);
      return exists
        ? prev.map((b) => (b.id === booking.id ? booking : b))
        : [booking, ...prev];
    });
  }, []);

  const cancelBooking = useCallback(
    async (bookingId) => {
      const updated = await bookingService.cancelBooking(bookingId);
      upsertBookingState(updated);
      return updated;
    },
    [upsertBookingState],
  );

  const submitBookingReview = useCallback(
    async (bookingId, rating, comment) => {
      const target = bookings.find((b) => b.id === bookingId);
      const review = await bookingService.addBookingReview(bookingId, {
        serviceId: target?.serviceId,
        professionalId: target?.professionalId,
        userName: user?.name || 'NearFix Customer',
        rating,
        comment,
      });
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? { ...b, reviewSubmitted: true, userReview: review }
            : b,
        ),
      );
      return review;
    },
    [bookings, user],
  );

  // Legacy cart helpers kept compatible with earlier routes
  const persistCart = useCallback(async (nextCart) => {
    setCart(nextCart);
    await setJsonItem(STORAGE_KEYS.CART, nextCart);
  }, []);

  const addToCart = useCallback(
    (service) => {
      const existing = cart.find((item) => item.service.id === service.id);
      const nextCart = existing
        ? cart.map((item) =>
            item.service.id === service.id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          )
        : [...cart, { service, quantity: 1 }];
      persistCart(nextCart);
    },
    [cart, persistCart],
  );

  const decrementCartItem = useCallback(
    (serviceId) => {
      const nextCart = cart
        .map((item) =>
          item.service.id === serviceId
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0);
      persistCart(nextCart);
    },
    [cart, persistCart],
  );

  const clearCart = useCallback(() => {
    persistCart([]);
  }, [persistCart]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const cartSubtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + (item.service.price ?? item.service.startingPrice ?? 0) * item.quantity,
        0,
      ),
    [cart],
  );

  const createBooking = useCallback(
    async ({ scheduledDate, scheduledSlot, paymentMethod, paymentId }) => {
      const primaryItem = cart[0];
      if (!primaryItem) return null;
      const created = await bookingService.createBooking({
        serviceId: primaryItem.service.id,
        pricingOptionId: primaryItem.service.pricingOptions?.[0]?.id,
        date: scheduledDate,
        timeSlot: scheduledSlot,
        addressId: selectedAddress?.id,
        paymentMethod: paymentMethod?.toLowerCase().includes('cash') ? 'cash' : 'upi',
        notes: '',
      });
      if (paymentId && created) {
        await bookingService.updateBookingAfterPayment(created.id, {
          paymentStatus: 'PAID',
          transactionId: paymentId,
        });
      }
      await refreshBookings();
      await clearCart();
      return created;
    },
    [cart, clearCart, refreshBookings, selectedAddress],
  );

  const subscribeToBooking = useCallback(
    (bookingId) => {
      if (!bookingId) return () => {};
      const timer = setInterval(async () => {
        const latest = await bookingService.getBookingById(bookingId);
        if (latest) {
          upsertBookingState(latest);
        }
      }, isBackendConfigured ? 8000 : 10000);
      return () => clearInterval(timer);
    },
    [upsertBookingState],
  );

  const advanceBookingStage = useCallback(async (bookingId) => {
    const latest = await bookingService.getBookingById(bookingId);
    if (latest) upsertBookingState(latest);
  }, [upsertBookingState]);

  return (
    <BookingContext.Provider
      value={{
        draft,
        initBookingDraft,
        updateDraft,
        resetDraft,
        location,
        isLocating,
        refreshLocation,
        selectLocation,
        addresses,
        isLoadingAddresses,
        selectedAddress,
        selectAddress,
        refreshAddresses,
        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,
        nearbyPros,
        isLoadingPros,
        refreshPros,
        bookings,
        isLoadingBookings,
        refreshBookings,
        upsertBookingState,
        cancelBooking,
        submitBookingReview,
        subscribeToBooking,
        advanceBookingStage,
        cart,
        cartCount,
        cartSubtotal,
        addToCart,
        decrementCartItem,
        clearCart,
        createBooking,
      }}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBookingContext() {
  const ctx = useContext(BookingContext);
  if (!ctx) {
    throw new Error('useBookingContext must be used inside BookingProvider');
  }
  return ctx;
}
