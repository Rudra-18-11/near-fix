import Constants from 'expo-constants';
import React from 'react';

import { LegalDocumentView } from '../../components/LegalDocumentView';

export default function AboutScreen() {
  const version = Constants.expoConfig?.version || '1.0.0';

  return (
    <LegalDocumentView
      title="About NearFix"
      updatedAt={`App Version ${version}`}
      sections={[
        {
          heading: 'Trusted Home Services On Demand',
          body: 'NearFix connects homeowners and tenants with vetted plumbers, electricians, AC technicians, appliance specialists, painters, and cleaners near you.',
        },
        {
          heading: 'Standardized Pricing & Guarantee',
          body: 'Every service package includes upfront pricing, verified professional profiles, real-time tracking, and a 30-day workmanship warranty.',
        },
        {
          heading: 'Built for Reliability',
          body: 'Need assistance? Visit Help & Support from your Profile tab to browse FAQs or raise a support ticket at any time.',
        },
      ]}
    />
  );
}
