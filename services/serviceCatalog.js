import { CONFIG, USE_MOCKS } from '../constants/config';
import { COLORS } from '../constants/theme';
import { formatDuration } from '../utils/formatters';
import { getWithRetry } from './api';
import { calculateDistanceKm, estimateEtaMinutes } from './locationService';
import { catalogMock } from './mocks/catalogMock';

const HEX_TO_COLOR_KEY = Object.entries(COLORS).reduce((acc, [key, val]) => {
  if (typeof val === 'string' && val.startsWith('#')) {
    acc[val.toUpperCase()] = key;
  }
  return acc;
}, {});

const TINT_TO_LIGHT_BG = {
  primary: 'primaryLight',
  primaryDark: 'primaryLight',
  accent: 'accentLight',
  accentDark: 'accentLight',
  success: 'successLight',
  warning: 'warningLight',
  danger: 'dangerLight',
  info: 'infoLight',
  purple: 'purpleLight',
  pink: 'pinkLight',
  teal: 'tealLight',
  orange: 'orangeLight',
};

const SERVICE_SORT_TO_BACKEND = {
  popularity: 'popularity',
  price_asc: 'priceAsc',
  priceAsc: 'priceAsc',
  price_desc: 'priceDesc',
  priceDesc: 'priceDesc',
  rating: 'rating',
};

const PRO_SORT_TO_BACKEND = {
  distance: 'nearest',
  nearest: 'nearest',
  rating: 'rating',
  price_asc: 'price',
  price: 'price',
};

function resolveColorKey(value, fallback = 'primary') {
  if (!value) return fallback;
  if (COLORS[value]) return value;
  return HEX_TO_COLOR_KEY[String(value).trim().toUpperCase()] || fallback;
}

function computeInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function normalizeCategory(cat) {
  const tintKey = cat.tintKey || resolveColorKey(cat.tintColor, 'primary');
  return {
    ...cat,
    id: String(cat.id),
    iconName: cat.iconName || cat.icon || 'construct-outline',
    tintKey,
    bgKey: cat.bgKey || TINT_TO_LIGHT_BG[tintKey] || 'primaryLight',
  };
}

function normalizeOffer(offer) {
  const startKey = resolveColorKey(offer.gradientStart, 'primary');
  const endKey = resolveColorKey(offer.gradientEnd, 'primaryDark');
  return {
    ...offer,
    id: String(offer.id),
    gradientKeys: offer.gradientKeys || [startKey, endKey],
  };
}

function normalizeService(s) {
  if (!s) return null;
  const inclusions = Array.isArray(s.inclusions) ? s.inclusions : [];
  const whatsIncluded =
    s.whatsIncluded ||
    inclusions
      .filter((i) => String(i.type || '').toUpperCase() === 'INCLUDED')
      .map((i) => i.text);
  const whatsNotIncluded =
    s.whatsNotIncluded ||
    inclusions
      .filter((i) => String(i.type || '').toUpperCase() === 'EXCLUDED')
      .map((i) => i.text);

  const tintKey = s.tintKey || resolveColorKey(s.tintColor, 'primary');
  const durationMinutes = Number(s.durationMinutes || 45);

  return {
    ...s,
    id: String(s.id),
    categoryId: String(s.categoryId ?? s.category?.id ?? ''),
    startingPrice: Number(s.startingPrice ?? s.price ?? 0),
    price: Number(s.price ?? s.startingPrice ?? 0),
    rating: Number(s.rating ?? 0),
    reviewCount: Number(s.reviewCount ?? 0),
    durationMinutes,
    duration: s.duration || formatDuration(durationMinutes),
    tintKey,
    bgKey: s.bgKey || TINT_TO_LIGHT_BG[tintKey] || 'primaryLight',
    whatsIncluded,
    whatsNotIncluded,
    pricingOptions: Array.isArray(s.pricingOptions)
      ? s.pricingOptions.map((opt) => ({
          ...opt,
          id: String(opt.id),
          price: Number(opt.price ?? 0),
          duration:
            opt.duration || formatDuration(opt.durationMinutes || durationMinutes),
        }))
      : [],
    faqs: Array.isArray(s.faqs)
      ? s.faqs.map((faq, idx) => ({
          id: String(faq.id ?? `faq-${idx}`),
          question: faq.question || '',
          answer: faq.answer || '',
        }))
      : [],
  };
}

function normalizePro(pro, center) {
  const origin = center || CONFIG.DEFAULT_COORDS;
  const proCoords =
    pro.location ||
    (typeof pro.latitude === 'number' && typeof pro.longitude === 'number'
      ? { latitude: pro.latitude, longitude: pro.longitude }
      : origin);

  const distanceKm =
    pro.distanceKm !== undefined && pro.distanceKm !== null
      ? Number(pro.distanceKm)
      : calculateDistanceKm(origin, proCoords);

  const languages = Array.isArray(pro.languages)
    ? pro.languages
    : String(pro.languages || 'English, Hindi')
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean);

  return {
    ...pro,
    id: String(pro.id),
    avatarInitials: pro.avatarInitials || computeInitials(pro.name),
    avatarColorKey:
      pro.avatarColorKey || resolveColorKey(pro.avatarColor, 'primary'),
    primarySkill: pro.primarySkill || 'Verified Specialist',
    rating: Number(pro.rating ?? 0),
    reviewCount: Number(pro.reviewCount ?? 0),
    experienceYears: Number(pro.experienceYears ?? 0),
    visitCharge: Number(pro.visitCharge ?? 0),
    isVerified: Boolean(pro.isVerified ?? pro.verified ?? true),
    isAvailableToday: Boolean(pro.isAvailableToday ?? pro.availableToday ?? true),
    distanceKm,
    etaMinutes: pro.etaMinutes ?? estimateEtaMinutes(distanceKm),
    languages,
    categoryIds: Array.isArray(pro.categoryIds)
      ? pro.categoryIds.map(String)
      : [],
    skills: Array.isArray(pro.skills) ? pro.skills.map(String) : [],
  };
}

export async function getCategories({ signal } = {}) {
  if (USE_MOCKS) {
    return catalogMock.getCategories();
  }

  const { data } = await getWithRetry('/categories', { signal });
  return Array.isArray(data) ? data.map(normalizeCategory) : [];
}

export async function getOffers({ signal } = {}) {
  if (USE_MOCKS) {
    return catalogMock.getOffers();
  }

  const { data } = await getWithRetry('/offers', { signal });
  return Array.isArray(data) ? data.map(normalizeOffer) : [];
}

export async function getPopularServices({ signal } = {}) {
  if (USE_MOCKS) {
    return catalogMock.getPopularServices();
  }

  const { data } = await getWithRetry('/services/popular', { signal });
  const list = Array.isArray(data?.items)
    ? data.items
    : Array.isArray(data)
      ? data
      : [];
  return list.map(normalizeService);
}

export async function getRecommendedServices({ signal } = {}) {
  if (USE_MOCKS) {
    return catalogMock.getRecommendedServices();
  }

  const { data } = await getWithRetry('/services', {
    params: { page: 1, pageSize: 6, sortBy: 'popularity' },
    signal,
  });
  const list = Array.isArray(data?.items)
    ? data.items
    : Array.isArray(data)
      ? data
      : [];
  return list.map(normalizeService);
}

export async function getServices({
  categoryId = '',
  category = '',
  query = '',
  q = '',
  sortBy = 'popularity',
  minRating = 0,
  page = 1,
  pageSize = 6,
  signal,
} = {}) {
  if (USE_MOCKS) {
    return catalogMock.getServices({
      categoryId,
      category,
      query,
      q,
      sortBy,
      minRating,
      page,
      pageSize,
    });
  }

  const effectiveCategory = categoryId || category;
  const effectiveQuery = String(query || q || '').trim();
  const mappedSort = SERVICE_SORT_TO_BACKEND[sortBy] || 'popularity';

  const { data } = await getWithRetry('/services', {
    params: {
      categoryId:
        effectiveCategory && effectiveCategory !== 'all'
          ? effectiveCategory
          : undefined,
      q: effectiveQuery || undefined,
      sortBy: mappedSort,
      minRating: minRating > 0 ? minRating : undefined,
      page,
      pageSize,
    },
    signal,
  });

  if (Array.isArray(data)) {
    const mapped = data.map(normalizeService);
    return {
      items: mapped,
      page: 1,
      totalPages: 1,
      totalItems: mapped.length,
    };
  }

  const items = Array.isArray(data?.items) ? data.items.map(normalizeService) : [];
  return {
    items,
    page: data?.page ?? page,
    totalPages: data?.totalPages ?? 1,
    totalItems: data?.totalItems ?? data?.totalElements ?? items.length,
  };
}

export async function searchServices(query, { signal } = {}) {
  const res = await getServices({ query, page: 1, pageSize: 20, signal });
  return res.items;
}

export async function getServiceById(id, { signal } = {}) {
  if (USE_MOCKS) {
    return catalogMock.getServiceById(id);
  }

  try {
    const { data } = await getWithRetry(`/services/${id}`, { signal });
    return normalizeService(data);
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function getProfessionalsForService(
  serviceId,
  { lat, lng, sortBy = 'distance', signal } = {},
) {
  if (USE_MOCKS) {
    return catalogMock.getProfessionalsForService(serviceId, { lat, lng, sortBy });
  }

  const center =
    typeof lat === 'number' && typeof lng === 'number'
      ? { latitude: lat, longitude: lng }
      : CONFIG.DEFAULT_COORDS;

  const { data } = await getWithRetry('/professionals', {
    params: {
      serviceId: serviceId || undefined,
      lat: center.latitude,
      lng: center.longitude,
      sortBy: PRO_SORT_TO_BACKEND[sortBy] || 'nearest',
    },
    signal,
  });

  return Array.isArray(data) ? data.map((p) => normalizePro(p, center)) : [];
}

export async function getNearbyProfessionals({
  serviceId,
  lat,
  lng,
  categoryId,
  radiusKm = 20,
  signal,
} = {}) {
  if (USE_MOCKS) {
    return catalogMock.getNearbyProfessionals({
      serviceId,
      lat,
      lng,
      categoryId,
      radiusKm,
    });
  }

  const center =
    typeof lat === 'number' && typeof lng === 'number'
      ? { latitude: lat, longitude: lng }
      : CONFIG.DEFAULT_COORDS;

  const { data } = await getWithRetry('/professionals', {
    params: {
      serviceId: serviceId || undefined,
      lat: center.latitude,
      lng: center.longitude,
      sortBy: 'nearest',
    },
    signal,
  });

  return Array.isArray(data) ? data.map((p) => normalizePro(p, center)) : [];
}

export async function getReviews(
  serviceId,
  { page = 1, pageSize = 6, ratingFilter = 0, signal } = {},
) {
  if (USE_MOCKS) {
    return catalogMock.getReviews(serviceId, { page, pageSize, ratingFilter });
  }

  const { data } = await getWithRetry(`/services/${serviceId}/reviews`, {
    params: {
      page,
      pageSize,
      rating: ratingFilter > 0 ? ratingFilter : undefined,
    },
    signal,
  });

  const breakdown = data?.ratingBreakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const totalReviews =
    data?.totalReviews ??
    Object.values(breakdown).reduce((sum, count) => sum + Number(count || 0), 0);

  return {
    items: Array.isArray(data?.items)
      ? data.items.map((r) => ({
          ...r,
          id: String(r.id),
          userName: r.userName || r.customerName || 'NearFix Customer',
          rating: Number(r.rating ?? 0),
          createdAt: r.createdAt || '',
        }))
      : [],
    averageRating: Number(data?.averageRating ?? 0),
    totalReviews,
    ratingBreakdown: breakdown,
    page: data?.page ?? page,
    totalPages: data?.totalPages ?? 1,
  };
}

export const serviceCatalog = {
  getCategories,
  getOffers,
  getPopularServices,
  getRecommendedServices,
  getServices,
  searchServices,
  getServiceById,
  getProfessionalsForService,
  getNearbyProfessionals,
  getReviews,
};
