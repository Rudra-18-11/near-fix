# NearFix Customer

Home-services booking mobile app built with **Expo (SDK 58)**, **Expo Router**, **JavaScript only (`.js` / `.jsx`)**, **React Native `StyleSheet`**, **Axios + JWT (`expo-secure-store`)**, `expo-location`, and `@expo/vector-icons`, prepared for the **Java + Spring Boot + MySQL** backend (Phase 8).

## Project Structure

```text
nearfix-customer/
├── app/
│   ├── _layout.jsx            # Root layout, AuthProvider/BookingProvider, auth guard
│   ├── index.jsx              # Splash & redirect logic
│   ├── onboarding.jsx         # 3-slide onboarding
│   ├── (auth)/
│   │   ├── _layout.jsx
│   │   ├── login.jsx
│   │   ├── signup.jsx
│   │   └── otp.jsx
│   ├── (tabs)/
│   │   ├── _layout.jsx
│   │   ├── index.jsx          # Home: location selector, search, offers, categories, popular
│   │   ├── explore.jsx        # Nearby professionals discovery & filters
│   │   ├── bookings.jsx       # Active bookings & history
│   │   └── profile.jsx        # Personal details, saved addresses, support & settings
│   ├── service/[id].jsx       # Service details, inclusions, pricing, nearby pros
│   ├── category/[id].jsx      # Category services & pros
│   ├── pro/[id].jsx           # Professional profile, ratings & reviews
│   └── booking/
│       ├── confirm.jsx        # Select pro, date/time slot, address & payment
│       └── [id].jsx           # Live status timeline, Start OTP, receipt & review
├── components/                # Button, Input, Card, ServiceCard, ProfessionalCard, RatingStars, SectionHeader, EmptyState, Loader, etc.
├── constants/                 # colors.js, typography.js, spacing.js, theme.js, config.js
├── hooks/                     # useAuth.js, useLocation.js, useDebounce.js, useBooking.js
├── services/                  # api.js, authService.js, serviceCatalog.js, bookingService.js, locationService.js
├── context/                   # AuthContext.jsx, BookingContext.jsx
├── utils/                     # validators.js, formatters.js, storage.js
├── data/                      # mockData.js
└── assets/                    # images, fonts, icons
```

## Quick Start

```bash
npm install
npx expo start
```

### Lint

```bash
npx expo lint
```
