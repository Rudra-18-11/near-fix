# NearFix Customer

Home-services booking mobile app built with React Native, Expo (SDK 58), Expo Router, JavaScript, and `StyleSheet`.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional environment config (`.env`):
   ```env
   EXPO_PUBLIC_API_URL=http://localhost:8080
   ```
   When `EXPO_PUBLIC_API_URL` is omitted, all services automatically run in **mock-first** mode backed by local fixtures (`data/`) and persistent device storage (`utils/storage.js`).
3. Start the app:
   ```bash
   npx expo start
   ```
   - Press `a` for Android emulator, `i` for iOS simulator, or `w` for Web.
   - Mock OTP for signup/login/phone-change verification: **`123456`**.
   - Mock promo codes during booking checkout: **`NEARFIX50`** (Rs. 50 off) and **`WELCOME10`** (10% off).
4. Lint & verify:
   ```bash
   npx eslint .
   npx expo lint
   ```

## Folder Structure

```text
near-fix/
├── app/
│   ├── _layout.jsx                 # Root Stack, AuthProvider, BookingProvider, auth guard
│   ├── index.jsx                   # Animated splash & bootstrap router
│   ├── onboarding.jsx              # 3-slide onboarding flow
│   ├── (auth)/                     # login.jsx, signup.jsx, otp.jsx
│   ├── (tabs)/                     # index.jsx (Home), explore.jsx, bookings.jsx, profile.jsx
│   ├── service/                    # [id].jsx, reviews/[id].jsx
│   ├── booking/                    # professional.jsx, schedule.jsx, address.jsx, summary.jsx, payment.jsx, success.jsx, [id].jsx
│   ├── profile/                    # edit.jsx, change-password.jsx, addresses.jsx, support.jsx, support/ticket.jsx, settings.jsx, about.jsx, terms.jsx, privacy.jsx
│   ├── category/[id].jsx           # Category service listing helper route
│   └── pro/[id].jsx                # Professional detail helper route
├── components/                     # Reusable design-system UI components
├── constants/                      # colors.js, typography.js, spacing.js, theme.js, config.js
├── context/                        # AuthContext.jsx, LocationContext.jsx, BookingContext.jsx
├── data/                           # Local mock datasets (categories, services, professionals, reviews, slots, addresses, offers, paymentMethods)
├── hooks/                          # useAppBootstrap.js, useAuth.js, useBooking.js, useDebounce.js, useLocation.js
├── services/                       # Axios instance + mock-first service layer
└── utils/                          # formatters.js, storage.js, validators.js
```

## Services Ready for Phase 8 Backend Integration

Every file in `services/` already checks `isBackendConfigured` (`EXPO_PUBLIC_API_URL`) and matches the Spring Boot REST contract:

| Service | Endpoints Covered |
| --- | --- |
| `services/api.js` | Shared Axios client with JWT bearer request interceptor & 401 session-clear response interceptor |
| `services/authService.js` | `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/send-otp`, `POST /api/auth/verify-otp` |
| `services/userService.js` | `GET /api/users/me`, `PUT /api/users/me`, `PUT /api/users/me/password`, `DELETE /api/users/me`, `GET/PUT /api/users/me/settings` |
| `services/serviceCatalog.js` | `GET /api/categories`, `GET /api/services`, `GET /api/services/{id}`, `GET /api/professionals`, `GET /api/services/{id}/reviews`, `GET /api/offers` |
| `services/bookingService.js` | `GET /api/bookings/slots`, `POST /api/bookings`, `GET /api/bookings`, `GET /api/bookings/{id}`, `PATCH /api/bookings/{id}/cancel`, `POST /api/bookings/{id}/rebook`, `POST /api/bookings/{id}/reviews` |
| `services/addressService.js` | `GET /api/addresses`, `POST /api/addresses`, `PUT /api/addresses/{id}`, `DELETE /api/addresses/{id}`, `PATCH /api/addresses/{id}/default` |
| `services/paymentService.js` | `POST /api/payments/initiate` |
| `services/supportService.js` | `GET /api/support/faqs`, `GET /api/support/tickets`, `POST /api/support/tickets` |
