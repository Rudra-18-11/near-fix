import { SAMPLE_ADDRESSES } from './addresses';
import { CATEGORIES } from './categories';
import { OFFERS, SAVED_CITIES } from './offers';
import { PAYMENT_METHODS } from './paymentMethods';
import { PROFESSIONALS } from './professionals';
import { REVIEWS } from './reviews';
import { SERVICES } from './services';

export {
  CATEGORIES,
  OFFERS,
  PAYMENT_METHODS,
  PROFESSIONALS,
  REVIEWS,
  SAMPLE_ADDRESSES,
  SAVED_CITIES,
  SERVICES,
};

export const SERVICE_CATEGORIES = CATEGORIES;

export const SERVICE_ITEMS = SERVICES.map((s) => ({
  ...s,
  title: s.name,
  description: s.shortDescription,
  price: s.startingPrice,
  popular: s.isPopular,
  includes: s.whatsIncluded,
  excludes: s.whatsNotIncluded,
}));

export const MOCK_PROFESSIONALS = PROFESSIONALS.map((pro) => ({
  ...pro,
  avatarColor: pro.avatarColorKey,
  verified: pro.isVerified,
  backgroundChecked: pro.isVerified,
  isAvailableNow: pro.isAvailableToday,
  recentReviews: REVIEWS.filter((r) => r.professionalId === pro.id).slice(0, 3),
}));

export const ONBOARDING_SLIDES = [
  {
    id: 'slide-1',
    icon: 'people-outline',
    badge: 'NEARBY SPECIALISTS',
    title: 'Find trusted nearby professionals',
    subtitle:
      'Discover background-checked plumbers, electricians, cleaners, and AC technicians around you.',
    accentKey: 'primary',
  },
  {
    id: 'slide-2',
    icon: 'calendar-outline',
    badge: 'EFFORTLESS SCHEDULING',
    title: 'Book in a few taps at your preferred time',
    subtitle:
      'Compare upfront pricing, choose a convenient 1-hour slot, and confirm your address in seconds.',
    accentKey: 'success',
  },
  {
    id: 'slide-3',
    icon: 'shield-checkmark-outline',
    badge: 'LIVE TRACKING & OTP',
    title: 'Track the service and pay securely',
    subtitle:
      'Follow your professional live with Start OTP verification and pay seamlessly via UPI, cards, or wallets.',
    accentKey: 'info',
  },
];

export const DEFAULT_ADDRESSES = SAMPLE_ADDRESSES;

export const TIME_SLOTS = [
  '09:00 AM - 10:00 AM',
  '10:30 AM - 11:30 AM',
  '12:00 PM - 01:00 PM',
  '02:30 PM - 03:30 PM',
  '04:00 PM - 05:00 PM',
  '06:00 PM - 07:00 PM',
];
