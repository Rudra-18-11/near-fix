# NearFix Customer — Docker & Production Setup Guide

This guide explains how to build, run, verify, and operate the Dockerized **NearFix** customer stack (`frontend`, `backend`, and `mysql`).

---

## 1. Docker Architecture

```text
  Browser / Client
         │
         ▼  (HTTP :3000 -> :80)
┌─────────────────────────────┐
│ nearfix-frontend (Nginx)    │  Static Expo Router Web bundle (/usr/share/nginx/html)
│ Serves UI + /healthz        │
│ Proxies /api/* & /actuator/*│
└──────────────┬──────────────┘
               │  http://backend:8080  (nearfix-network bridge)
               ▼
┌─────────────────────────────┐
│ nearfix-backend (SpringBoot)│  Java 17 JRE Alpine (non-root user `nearfix`, :8080)
│ Flyway V1-V3 + REST API     │
└──────────────┬──────────────┘
               │  jdbc:mysql://mysql:3306/nearfix
               ▼
┌─────────────────────────────┐
│ nearfix-mysql (MySQL 8.0)   │  Persistent named volume `mysql_data`
└─────────────────────────────┘
```

### Container Structure
- **Customer Frontend (`./Dockerfile`, `docker/nginx-entrypoint.sh`, `nginx.conf`, `.dockerignore`)**
  - **Builder stage** (`node:22-alpine`): runs `npm ci` and `npx expo export --platform web --output-dir dist` with public build-time flags (`EXPO_PUBLIC_*`).
  - **Runtime stage** (`nginx:1.27-alpine`): generates `/etc/nginx/conf.d/default.conf` on startup via `docker/nginx-entrypoint.sh` using `PORT` (default `80`) and `BACKEND_URL` (with `/etc/resolv.conf` IPv4/IPv6 resolver and variable-based `proxy_pass`), handles Expo Router client/HTML routing via `try_files`, reverse-proxies `/api/*` and `/actuator/*`, and exposes `/healthz`.
- **Backend API (`./nearfix-backend/Dockerfile`, `nearfix-backend/.dockerignore`)**
  - **Builder stage** (`maven:3.9.9-eclipse-temurin-17-alpine`): caches dependencies and packages the Spring Boot executable JAR (`mvn -B -Dmaven.test.skip=true package`).
  - **Runtime stage** (`eclipse-temurin:17-jre-alpine`): runs as a non-root `nearfix` user on port `8080` with container-aware JVM flags and `/actuator/health` healthcheck.
- **Database (`mysql:8.0`)**
  - Persists database files in the named Docker volume `mysql_data` and validates readiness via `mysqladmin ping` before `backend` starts.

---

## 2. Prerequisites

- **Docker Engine** `24+` (or **Docker Desktop** on Windows/macOS)
- **Docker Compose v2+** (`docker compose version`)
- Free host ports `3000`, `8080`, and `3307` (mapped to container MySQL `3306`, overridable via `.env`)

---

## 3. Environment Configuration

1. Copy the template to create your local `.env` (already excluded from Git and Docker build contexts):
   ```powershell
   Copy-Item .env.example .env
   ```
2. Open `.env` and replace all placeholder credentials with strong values:
   - `MYSQL_PASSWORD` and `MYSQL_ROOT_PASSWORD`
   - `JWT_SECRET` (at least 32 random characters / 256 bits)
   - `CORS_ALLOWED_ORIGINS` (comma-separated origins, e.g. `https://app.nearfix.app,http://localhost:3000`)
   - `OTP_MOCK=false` and `MSG91_*` / `TWILIO_*` credentials for production SMS (or `OTP_MOCK=true` for local testing with `123456`)
3. Never commit `.env` or pass real secrets as frontend `EXPO_PUBLIC_*` build arguments.

---

## 4. Docker Commands

1. **Build all Docker images**:
   ```powershell
   docker compose build
   ```
2. **Start all containers in the background**:
   ```powershell
   docker compose up -d
   ```
3. **Check container status and health**:
   ```powershell
   docker compose ps
   ```
4. **View container logs**:
   ```powershell
   docker compose logs -f
   docker compose logs -f backend
   docker compose logs -f frontend
   docker compose logs -f mysql
   ```
5. **Restart containers**:
   ```powershell
   docker compose restart
   ```
6. **Stop containers (preserves `mysql_data` volume)**:
   ```powershell
   docker compose down
   ```
7. **Rebuild images after code or `.env` `EXPO_PUBLIC_*` changes**:
   ```powershell
   docker compose up -d --build
   ```
   *(To also wipe the database volume during a clean reset: `docker compose down -v`.)*

---

## 5. Verifying the Running Stack

- **Frontend**: `http://localhost:3000` (and `http://localhost:3000/healthz` -> `ok`)
- **Backend Direct Health**: `http://localhost:8080/actuator/health` and `http://localhost:8080/api/health`
- **Backend via Frontend Proxy**: `http://localhost:3000/api/health`
- **Swagger UI** (enable `SPRING_PROFILES_ACTIVE=dev` or check `v3/api-docs`): `http://localhost:8080/swagger-ui.html`

---

## 6. Troubleshooting Common Errors

- **`MYSQL_PASSWORD must be set in .env` / `JWT_SECRET must be set in .env`**:
  Make sure you created `.env` from `.env.example` in the same folder as `docker-compose.yml` (or pass `--env-file path/to/.env`).
- **Backend exits immediately with Flyway/MySQL connection errors**:
  Check `docker compose logs backend` and `docker compose logs mysql`. Ensure `MYSQL_USER` / `MYSQL_PASSWORD` match existing volume credentials if `mysql_data` was initialized earlier with a different password (run `docker compose down -v` to recreate a fresh volume if needed).
- **Frontend changes or `EXPO_PUBLIC_*` env updates didn't take effect**:
  Expo web bakes `EXPO_PUBLIC_*` variables at image build time. Rebuild with `docker compose build --no-cache frontend && docker compose up -d frontend`.
- **Port `3000`, `8080`, or `3306` already in use**:
  Change `FRONTEND_PORT`, `BACKEND_PORT`, or `DB_PORT` in `.env` (for example `DB_PORT=3307`) without touching container internal ports.
- **CORS blocked in browser**:
  Verify the browser origin (scheme + host + port) is listed in `CORS_ALLOWED_ORIGINS` in `.env` and recreate the backend container (`docker compose up -d backend`).

---

## 7. Railway Deployment Notes

When deploying `frontend`, `backend`, and `MySQL` as separate Railway services:

- **Frontend service (`./Dockerfile`)**:
  - Set `BACKEND_URL=http://${{nearfix-backend.RAILWAY_PRIVATE_DOMAIN}}:${{nearfix-backend.PORT}}` (replacing `nearfix-backend` with your actual backend service name in Railway), or use the backend's public `https://...` URL if private networking is disabled.
  - Railway injects `PORT` automatically; Nginx binds to `$PORT` and discovers Railway's internal IPv6/IPv4 DNS resolver from `/etc/resolv.conf` on startup.
- **Backend service (`./nearfix-backend/Dockerfile`)**:
  - Set `SPRING_PROFILES_ACTIVE=prod`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, `OTP_MOCK`, and reference Railway MySQL variables (`MYSQLHOST`, `MYSQLPORT`, `MYSQLDATABASE`, `MYSQLUSER`, `MYSQLPASSWORD`).
  - Remember to set **Root Directory** to `nearfix-backend` for the backend service.
