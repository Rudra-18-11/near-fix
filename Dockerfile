# syntax=docker/dockerfile:1

# ---- Stage 1: Build static Expo Router web bundle ----
FROM node:22-alpine AS builder
WORKDIR /app

ENV CI=1
ENV EXPO_NO_TELEMETRY=1

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Public build-time configuration (no secrets)
ARG APP_ENV=production
ARG EXPO_PUBLIC_APP_ENV=production
ARG EXPO_PUBLIC_API_URL=/api
ARG EXPO_PUBLIC_USE_MOCKS=false
ARG EXPO_PUBLIC_ENABLE_PAYMENTS=true
ARG EXPO_PUBLIC_ENABLE_PAY_AFTER_SERVICE=true
ARG EXPO_PUBLIC_ENABLE_PUSH_NOTIFICATIONS=false
ARG EXPO_PUBLIC_ENABLE_DEBUG_TOOLS=false
ARG EXPO_PUBLIC_RAZORPAY_KEY_ID=
ARG EXPO_PUBLIC_SENTRY_DSN=

ENV APP_ENV=$APP_ENV
ENV EXPO_PUBLIC_APP_ENV=$EXPO_PUBLIC_APP_ENV
ENV EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL
ENV EXPO_PUBLIC_USE_MOCKS=$EXPO_PUBLIC_USE_MOCKS
ENV EXPO_PUBLIC_ENABLE_PAYMENTS=$EXPO_PUBLIC_ENABLE_PAYMENTS
ENV EXPO_PUBLIC_ENABLE_PAY_AFTER_SERVICE=$EXPO_PUBLIC_ENABLE_PAY_AFTER_SERVICE
ENV EXPO_PUBLIC_ENABLE_PUSH_NOTIFICATIONS=$EXPO_PUBLIC_ENABLE_PUSH_NOTIFICATIONS
ENV EXPO_PUBLIC_ENABLE_DEBUG_TOOLS=$EXPO_PUBLIC_ENABLE_DEBUG_TOOLS
ENV EXPO_PUBLIC_RAZORPAY_KEY_ID=$EXPO_PUBLIC_RAZORPAY_KEY_ID
ENV EXPO_PUBLIC_SENTRY_DSN=$EXPO_PUBLIC_SENTRY_DSN

RUN npx expo export --platform web --output-dir dist

# ---- Stage 2: Lightweight Nginx production runtime ----
FROM nginx:1.27-alpine AS runtime

ENV PORT=80
ENV BACKEND_URL=

RUN rm -rf /usr/share/nginx/html/*
COPY --from=builder /app/dist /usr/share/nginx/html
COPY docker/nginx-entrypoint.sh /docker-entrypoint.d/15-nearfix-nginx.sh
RUN sed -i 's/\r$//' /docker-entrypoint.d/15-nearfix-nginx.sh \
    && chmod +x /docker-entrypoint.d/15-nearfix-nginx.sh

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD sh -c 'wget -qO- "http://127.0.0.1:${PORT:-80}/healthz" || exit 1'

CMD ["nginx", "-g", "daemon off;"]
