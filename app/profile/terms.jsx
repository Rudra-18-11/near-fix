import React from 'react';

import { LegalDocumentView } from '../../components/LegalDocumentView';

export default function TermsScreen() {
  return (
    <LegalDocumentView
      title="Terms and Conditions"
      updatedAt="Last updated: December 2026"
      sections={[
        {
          heading: '1. Service Bookings',
          body: 'Bookings scheduled on NearFix are fulfilled by independent, background-verified service partners. Time slots represent arrival windows subject to traffic and prior job completion.',
        },
        {
          heading: '2. Pricing & Taxes',
          body: 'Displayed prices include standard inspection or service charges as itemized in the booking summary. Additional spare parts replaced with your approval are billed separately.',
        },
        {
          heading: '3. Cancellations & Rescheduling',
          body: 'Bookings can be cancelled free of charge before a professional begins service (prior to In Progress status). Repeated late cancellations may attract a visit fee.',
        },
        {
          heading: '4. Warranty & Safety',
          body: 'NearFix provides a 30-day service warranty on covered repairs booked and recorded inside the app.',
        },
      ]}
    />
  );
}
