import { CONFIG } from '../../constants/config';
import { CATEGORIES } from '../../data/categories';
import { MOCK_PROFESSIONALS, SERVICE_ITEMS } from '../../data/mockData';
import { OFFERS } from '../../data/offers';
import { REVIEWS } from '../../data/reviews';
import { calculateDistanceKm, estimateEtaMinutes } from '../locationService';

const MOCK_CATALOG_DELAY_MS = 400;
let mockSubmittedReviews = [];

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function addMockReview(review) {
  mockSubmittedReviews = [
    review,
    ...mockSubmittedReviews.filter((r) => r.id !== review.id),
  ];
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

export const catalogMock = {
  async getCategories() {
    await wait(MOCK_CATALOG_DELAY_MS);
    return CATEGORIES;
  },

  async getOffers() {
    await wait(MOCK_CATALOG_DELAY_MS);
    return OFFERS;
  },

  async getPopularServices() {
    await wait(MOCK_CATALOG_DELAY_MS);
    return SERVICE_ITEMS.filter((s) => s.isPopular);
  },

  async getRecommendedServices() {
    await wait(MOCK_CATALOG_DELAY_MS);
    return SERVICE_ITEMS.slice(0, 6);
  },

  async getServices({
    categoryId = '',
    category = '',
    query = '',
    q = '',
    sortBy = 'popularity',
    minRating = 0,
    page = 1,
    pageSize = 6,
  } = {}) {
    await wait(MOCK_CATALOG_DELAY_MS);
    const effectiveCategory = categoryId || category;
    const needle = String(query || q || '').trim().toLowerCase();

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

    if (sortBy === 'price_asc' || sortBy === 'priceAsc') {
      filtered = [...filtered].sort((a, b) => a.startingPrice - b.startingPrice);
    } else if (sortBy === 'price_desc' || sortBy === 'priceDesc') {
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

    return {
      items: filtered.slice(startIdx, startIdx + pageSize),
      page: safePage,
      totalPages,
      totalItems,
    };
  },

  async getServiceById(id) {
    await wait(MOCK_CATALOG_DELAY_MS);
    return SERVICE_ITEMS.find((s) => s.id === id) || null;
  },

  async getProfessionalsForService(serviceId, { lat, lng, sortBy = 'distance' } = {}) {
    await wait(MOCK_CATALOG_DELAY_MS);
    const center =
      typeof lat === 'number' && typeof lng === 'number'
        ? { latitude: lat, longitude: lng }
        : CONFIG.DEFAULT_COORDS;

    const service = SERVICE_ITEMS.find((s) => s.id === serviceId);
    const list = MOCK_PROFESSIONALS.filter((pro) => {
      if (!serviceId) return true;
      if (Array.isArray(pro.skills) && pro.skills.includes(serviceId)) return true;
      return service ? pro.categoryIds.includes(service.categoryId) : false;
    }).map((pro) => enrichPro(pro, center));

    if (sortBy === 'rating') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    if (sortBy === 'price_asc' || sortBy === 'price') {
      return [...list].sort((a, b) => (a.visitCharge || 0) - (b.visitCharge || 0));
    }
    return [...list].sort((a, b) => a.distanceKm - b.distanceKm);
  },

  async getNearbyProfessionals({ serviceId, lat, lng, categoryId, radiusKm = 20 } = {}) {
    await wait(MOCK_CATALOG_DELAY_MS);
    const center =
      typeof lat === 'number' && typeof lng === 'number'
        ? { latitude: lat, longitude: lng }
        : CONFIG.DEFAULT_COORDS;

    const resolvedCategory =
      categoryId ||
      (serviceId ? SERVICE_ITEMS.find((s) => s.id === serviceId)?.categoryId : undefined);

    return MOCK_PROFESSIONALS.filter(
      (pro) => !resolvedCategory || pro.categoryIds.includes(resolvedCategory),
    )
      .map((pro) => enrichPro(pro, center))
      .filter((pro) => pro.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  },

  async getReviews(serviceId, { page = 1, pageSize = 6, ratingFilter = 0 } = {}) {
    await wait(MOCK_CATALOG_DELAY_MS);
    const allForService = [...mockSubmittedReviews, ...REVIEWS].filter(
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

    const averageRating =
      totalCount > 0 ? Math.round((sum / totalCount) * 100) / 100 : 0;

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
  },
};
