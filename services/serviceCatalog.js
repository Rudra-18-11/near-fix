import { CONFIG, isBackendConfigured } from '../constants/config';
import { CATEGORIES } from '../data/categories';
import { MOCK_PROFESSIONALS, SERVICE_ITEMS } from '../data/mockData';
import { OFFERS } from '../data/offers';
import { REVIEWS } from '../data/reviews';
import { reviewsStorage } from '../utils/storage';
import { api } from './api';
import { calculateDistanceKm, estimateEtaMinutes } from './locationService';

const MOCK_CATALOG_DELAY_MS = 480;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function enrichPro(pro, center) {
  const origin = center || CONFIG.DEFAULT_COORDS;
  const distanceKm = calculateDistanceKm(origin, pro.location);
  return {
    ...pro,
    distanceKm,
    etaMinutes: estimateEtaMinutes(distanceKm),
  };
}

export async function getCategories() {
  if (isBackendConfigured) {
    const { data } = await api.get('/api/categories');
    return Array.isArray(data) ? data : [];
  }

  await wait(MOCK_CATALOG_DELAY_MS);
  return CATEGORIES;
}

export async function getOffers() {
  if (isBackendConfigured) {
    const { data } = await api.get('/api/offers');
    return Array.isArray(data) ? data : [];
  }

  await wait(MOCK_CATALOG_DELAY_MS);
  return OFFERS;
}

export async function getPopularServices() {
  if (isBackendConfigured) {
    const { data } = await api.get('/api/services', { params: { popular: true } });
    return Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
  }

  await wait(MOCK_CATALOG_DELAY_MS);
  return SERVICE_ITEMS.filter((s) => s.isPopular);
}

export async function getRecommendedServices() {
  if (isBackendConfigured) {
    const { data } = await api.get('/api/services');
    return Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
  }

  await wait(MOCK_CATALOG_DELAY_MS);
  return SERVICE_ITEMS.slice(0, 6);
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
} = {}) {
  const effectiveCategory = categoryId || category;
  const effectiveQuery = String(query || q || '').trim();

  if (isBackendConfigured) {
    const { data } = await api.get('/api/services', {
      params: {
        category: effectiveCategory || undefined,
        q: effectiveQuery || undefined,
        sortBy,
        minRating: minRating || undefined,
        page,
        pageSize,
      },
    });
    if (Array.isArray(data)) {
      return { items: data, page: 1, totalPages: 1, totalItems: data.length };
    }
    return data;
  }

  await wait(MOCK_CATALOG_DELAY_MS);
  const needle = effectiveQuery.toLowerCase();

  let filtered = SERVICE_ITEMS.filter((s) => {
    if (effectiveCategory && effectiveCategory !== 'all' && s.categoryId !== effectiveCategory) {
      return false;
    }
    if (minRating > 0 && Number(s.rating) < minRating) {
      return false;
    }
    if (needle) {
      const hay = `${s.name} ${s.shortDescription} ${s.categoryId}`.toLowerCase();
      return hay.includes(needle);
    }
    return true;
  });

  if (sortBy === 'price_asc') {
    filtered = [...filtered].sort((a, b) => a.startingPrice - b.startingPrice);
  } else if (sortBy === 'price_desc') {
    filtered = [...filtered].sort((a, b) => b.startingPrice - a.startingPrice);
  } else if (sortBy === 'rating') {
    filtered = [...filtered].sort((a, b) => b.rating - a.rating);
  } else {
    filtered = [...filtered].sort((a, b) => b.reviewCount - a.reviewCount);
  }

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const items = filtered.slice(startIdx, startIdx + pageSize);

  return {
    items,
    page: safePage,
    totalPages,
    totalItems,
  };
}

export async function searchServices(query) {
  const res = await getServices({ query, page: 1, pageSize: 20 });
  return res.items;
}

export async function getServiceById(id) {
  if (isBackendConfigured) {
    const { data } = await api.get(`/api/services/${id}`);
    return data || null;
  }

  await wait(MOCK_CATALOG_DELAY_MS);
  return SERVICE_ITEMS.find((s) => s.id === id) || null;
}

export async function getProfessionalsForService(
  serviceId,
  { lat, lng, sortBy = 'distance' } = {}
) {
  const center =
    typeof lat === 'number' && typeof lng === 'number'
      ? { latitude: lat, longitude: lng }
      : CONFIG.DEFAULT_COORDS;

  if (isBackendConfigured) {
    const { data } = await api.get('/api/professionals', {
      params: {
        serviceId: serviceId || undefined,
        lat: center.latitude,
        lng: center.longitude,
        sortBy,
      },
    });
    return Array.isArray(data) ? data.map((p) => enrichPro(p, center)) : [];
  }

  await wait(MOCK_CATALOG_DELAY_MS);
  const service = SERVICE_ITEMS.find((s) => s.id === serviceId);
  const list = MOCK_PROFESSIONALS.filter((pro) => {
    if (!serviceId) return true;
    if (Array.isArray(pro.skills) && pro.skills.includes(serviceId)) return true;
    return service ? pro.categoryIds.includes(service.categoryId) : false;
  }).map((pro) => enrichPro(pro, center));

  if (sortBy === 'rating') {
    return [...list].sort((a, b) => b.rating - a.rating);
  }
  if (sortBy === 'price_asc') {
    return [...list].sort((a, b) => (a.visitCharge || 0) - (b.visitCharge || 0));
  }
  return [...list].sort((a, b) => a.distanceKm - b.distanceKm);
}

export async function getNearbyProfessionals({
  serviceId,
  lat,
  lng,
  categoryId,
  radiusKm = 20,
} = {}) {
  const center =
    typeof lat === 'number' && typeof lng === 'number'
      ? { latitude: lat, longitude: lng }
      : CONFIG.DEFAULT_COORDS;

  if (isBackendConfigured) {
    const { data } = await api.get('/api/professionals', {
      params: {
        serviceId: serviceId || undefined,
        lat: center.latitude,
        lng: center.longitude,
      },
    });
    return Array.isArray(data) ? data.map((p) => enrichPro(p, center)) : [];
  }

  await wait(MOCK_CATALOG_DELAY_MS);
  const resolvedCategory =
    categoryId ||
    (serviceId ? SERVICE_ITEMS.find((s) => s.id === serviceId)?.categoryId : undefined);

  return MOCK_PROFESSIONALS.filter(
    (pro) => !resolvedCategory || pro.categoryIds.includes(resolvedCategory)
  )
    .map((pro) => enrichPro(pro, center))
    .filter((pro) => pro.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export async function getReviews(
  serviceId,
  { page = 1, pageSize = 6, ratingFilter = 0 } = {}
) {
  if (isBackendConfigured) {
    const { data } = await api.get(`/api/services/${serviceId}/reviews`, {
      params: { page, pageSize, rating: ratingFilter || undefined },
    });
    return data;
  }

  await wait(MOCK_CATALOG_DELAY_MS);
  const storedReviews = await reviewsStorage.getReviews();
  const allForService = [...storedReviews, ...REVIEWS].filter(
    (r) => r.serviceId === serviceId,
  );
  const totalCount = allForService.length;
  const ratingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  let sum = 0;
  for (const rev of allForService) {
    const star = Math.min(5, Math.max(1, Math.round(rev.rating)));
    ratingBreakdown[star] += 1;
    sum += rev.rating;
  }

  const averageRating = totalCount > 0 ? Math.round((sum / totalCount) * 100) / 100 : 0;

  const filtered =
    ratingFilter > 0
      ? allForService.filter((r) => Math.round(r.rating) === ratingFilter)
      : allForService;

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(startIdx, startIdx + pageSize),
    averageRating,
    totalReviews: totalCount,
    ratingBreakdown,
    page: safePage,
    totalPages,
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
