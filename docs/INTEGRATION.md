# NearFix Spring Boot Integration Guide

## 1. Running Backend + Mobile App Together

1. Start MySQL and run the Spring Boot backend (`nearfix-backend`) on port `8080`:
   ```powershell
   cd nearfix-backend
   mvn spring-boot:run
   ```
   Verify health & Swagger:
   - `http://localhost:8080/actuator/health`
   - `http://localhost:8080/swagger-ui.html`
2. Configure `nearfix-customer/.env` from `.env.example`:
   - **Android Emulator**:
     ```env
     EXPO_PUBLIC_API_URL=http://10.0.2.2:8080/api
     EXPO_PUBLIC_USE_MOCKS=false
     ```
   - **iOS Simulator / Web**:
     ```env
     EXPO_PUBLIC_API_URL=http://localhost:8080/api
     EXPO_PUBLIC_USE_MOCKS=false
     ```
   - **Physical Phone (same Wi-Fi LAN)**:
     ```env
     EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:8080/api
     EXPO_PUBLIC_USE_MOCKS=false
     ```
   - To fall back to offline mock fixtures (`services/mocks/`), set `EXPO_PUBLIC_USE_MOCKS=true`.
3. Restart Expo clearing the env cache whenever `.env` changes:
   ```powershell
   npx expo start -c
   ```

## 2. Finding Your LAN IP (Physical Device)

- **Windows (PowerShell / CMD)**: run `ipconfig` and copy the `IPv4 Address` under your active Wi-Fi adapter (e.g. `192.168.1.42`).
- **macOS**: run `ipconfig getifaddr en0` (or System Settings > Wi-Fi > Details).
- **Linux**: run `hostname -I` and use the primary local IPv4 address.
- Ensure port `8080` is allowed through the host firewall and `CORS_ALLOWED_ORIGINS` includes your Expo URL if testing on web.

## 3. Service-to-Endpoint Mapping

| Service File | Function | HTTP Endpoint |
| --- | --- | --- |
| `services/authService.js` | `signup` | `POST /api/auth/signup` |
| `services/authService.js` | `login` | `POST /api/auth/login` |
| `services/authService.js` | `sendOtp` | `POST /api/auth/send-otp` |
| `services/authService.js` | `verifyOtp` | `POST /api/auth/verify-otp` |
| `services/authService.js` | `getMe` | `GET /api/users/me` |
| `services/userService.js` | `getProfile` / `updateProfile` | `GET` / `PUT /api/users/me` |
| `services/userService.js` | `changePassword` | `PUT /api/users/me/password` |
| `services/userService.js` | `deleteAccount` | `DELETE /api/users/me` |
| `services/serviceCatalog.js` | `getCategories` | `GET /api/categories` |
| `services/serviceCatalog.js` | `getPopularServices` | `GET /api/services/popular` |
| `services/serviceCatalog.js` | `getServices` / `getRecommendedServices` / `searchServices` | `GET /api/services?categoryId=&q=&sortBy=&minRating=&page=&pageSize=` |
| `services/serviceCatalog.js` | `getServiceById` | `GET /api/services/{id}` |
| `services/serviceCatalog.js` | `getOffers` | `GET /api/offers` |
| `services/serviceCatalog.js` | `getProfessionalsForService` / `getNearbyProfessionals` | `GET /api/professionals?serviceId=&lat=&lng=&sortBy=` |
| `services/serviceCatalog.js` | `getReviews` | `GET /api/services/{id}/reviews?page=&pageSize=&rating=` |
| `services/addressService.js` | `getAddresses` / `addAddress` | `GET` / `POST /api/addresses` |
| `services/addressService.js` | `updateAddress` / `deleteAddress` | `PUT` / `DELETE /api/addresses/{id}` |
| `services/addressService.js` | `setDefaultAddress` | `PATCH /api/addresses/{id}/default` |
| `services/bookingService.js` | `getAvailableSlots` | `GET /api/bookings/slots?professionalId=&date=` |
| `services/bookingService.js` | `validateCoupon` | `POST /api/coupons/validate` |
| `services/bookingService.js` | `createBooking` | `POST /api/bookings` |
| `services/bookingService.js` | `getBookings` / `getBookingById` | `GET /api/bookings`, `GET /api/bookings/{id}` |
| `services/bookingService.js` | `cancelBooking` | `PATCH /api/bookings/{id}/cancel` |
| `services/bookingService.js` | `rebook` | `POST /api/bookings/{id}/rebook-draft` |
| `services/bookingService.js` | `addBookingReview` | `POST /api/bookings/{id}/review` |
| `services/paymentService.js` | `initiatePayment` | `POST /api/payments/initiate` |
| `services/supportService.js` | `getFaqs` | `GET /api/support/faqs` |
| `services/supportService.js` | `getTickets` / `submitTicket` | `GET` / `POST /api/support/tickets` |

## 4. Manual End-to-End Verification Checklist

1. **Auth & Session Restore**:
   - Sign up with name, 10-digit phone, email, and password; verify OTP with dev code `123456` (`otp.mock=true` on backend).
   - Force-close and reopen app: `GET /api/users/me` restores the session into `(tabs)`.
   - Logout and sign in again with phone/email + password; confirm validation `fieldErrors` appear inline on bad inputs.
2. **Discovery & Geo Sort**:
   - Home loads categories, offers, popular, and recommended services.
   - Explore debounced search, category chip filtering, rating/price sorting, and infinite pagination work; stale queries cancel cleanly via `AbortController`.
   - Service details show inclusions, pricing options, reviews breakdown, and distance-sorted professionals using `lat`/`lng`.
3. **Booking, Coupons, Payment & Lifecycle**:
   - Apply `NEARFIX50` or `WELCOME10` on Summary -> server validates via `POST /coupons/validate` and returns discount preview; confirm creates booking with server totals.
   - Simulate a taken slot (`409 Conflict`) -> verify friendly banner + **Pick Another Slot** sends user back to `/booking/schedule`.
   - Test both online payment & Cash after service on `/booking/payment`.
   - Track booking on `/booking/[id]` (auto-polls `GET /api/bookings/{id}` every 10s), test Cancel before `IN_PROGRESS`, and submit a review once `COMPLETED`.
4. **History, Profile & Expired JWT**:
   - Filter/search Bookings tab, tap **Rebook**, and verify prefilled draft skips to schedule.
   - Edit profile, change password, CRUD saved addresses, and raise a support ticket.
   - Expire/invalidate JWT mid-booking -> app clears token and redirects once to Login without wiping the active booking draft, and tapping retry on offline lists recovers once server returns.
