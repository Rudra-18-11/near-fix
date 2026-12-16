import React from 'react';

import { LegalDocumentView } from '../../components/LegalDocumentView';

export default function PrivacyScreen() {
  return (
    <LegalDocumentView
      title="Privacy Policy"
      updatedAt="Last updated: December 2026"
      sections={[
        {
          heading: '1. Information We Collect',
          body: 'NearFix collects only the details needed to deliver home services reliably: your name, mobile number, optional email address, saved service addresses, and booking history.',
        },
        {
          heading: '2. Location Usage',
          body: 'Location permission is used solely to detect nearby professionals, auto-fill your service address, and display accurate availability in your city.',
        },
        {
          heading: '3. Data Protection',
          body: 'Authentication tokens are stored securely in encrypted device storage (SecureStore), and you can clear or delete your local account data at any time from Settings.',
        },
      ]}
    />
  );
}
