import { CONFIG, isBackendConfigured } from '../constants/config';
import { ONBOARDING_SLIDES } from '../data/mockData';
import { api } from './api';

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getOnboardingSlides() {
  if (isBackendConfigured) {
    const { data } = await api.get('/api/onboarding');
    return Array.isArray(data) ? data : [];
  }

  await wait(CONFIG.MOCK_DELAY_MS);
  return ONBOARDING_SLIDES;
}
