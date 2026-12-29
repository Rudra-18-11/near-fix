#!/bin/sh
set -eu

PORT="${PORT:-80}"

# Collect container DNS nameservers (bracket IPv6 resolvers as required by Nginx)
RESOLVERS="$(awk '/^nameserver/{
  ip=$2;
  if (ip ~ /:/) printf "[%s] ", ip;
  else printf "%s ", ip;
}' /etc/resolv.conf 2>/dev/null | sed 's/[[:space:]]*$//')"

if [ -z "$RESOLVERS" ]; then
  RESOLVERS="127.0.0.11"
fi

RAW_BACKEND="${BACKEND_URL:-}"
if [ -z "$RAW_BACKEND" ] && [ -n "${BACKEND_HOST:-}" ]; then
  RAW_BACKEND="http://${BACKEND_HOST}:${BACKEND_PORT:-8080}"
fi

case "$RAW_BACKEND" in
  ""|http://*|https://*) ;;
  *) RAW_BACKEND="http://${RAW_BACKEND}" ;;
esac

BACKEND_ORIGIN="${RAW_BACKEND%/}"

if [ -n "$BACKEND_ORIGIN" ]; then
  API_PROXY_BLOCK="
    location /api/ {
        set \$backend_upstream \"${BACKEND_ORIGIN}\";
        proxy_pass \$backend_upstream;
        proxy_ssl_server_name on;
        proxy_http_version 1.1;
        proxy_set_header Host \$proxy_host;
        proxy_set_header X-Forwarded-Host \$http_host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_connect_timeout 10s;
        proxy_read_timeout 30s;
    }

    location /actuator/ {
        set \$backend_upstream \"${BACKEND_ORIGIN}\";
        proxy_pass \$backend_upstream;
        proxy_ssl_server_name on;
        proxy_http_version 1.1;
        proxy_set_header Host \$proxy_host;
        proxy_set_header X-Forwarded-Host \$http_host;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }"
  echo "[nearfix-nginx] Listening on port ${PORT}; proxying /api/ -> ${BACKEND_ORIGIN} (resolver: ${RESOLVERS})"
else
  API_PROXY_BLOCK='
    location /api/ {
        default_type application/json;
        return 503 "{\"status\":503,\"error\":\"Service Unavailable\",\"message\":\"BACKEND_URL environment variable is not configured.\"}";
    }'
  echo "[nearfix-nginx] WARNING: BACKEND_URL is not set. Serving static frontend on port ${PORT}; /api/ will return 503." >&2
fi

export PORT RESOLVERS API_PROXY_BLOCK

cat <<EOF > /etc/nginx/conf.d/default.conf
server {
    listen ${PORT};
    listen [::]:${PORT};
    server_name _;

    resolver ${RESOLVERS} valid=10s;

    root /usr/share/nginx/html;
    index index.html;

    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;

    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Lightweight container healthcheck endpoint
    location = /healthz {
        access_log off;
        add_header Content-Type text/plain;
        return 200 "ok\n";
    }

    # Long-term cache for fingerprinted Expo static bundles
    location /_expo/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files \$uri =404;
    }

    location /assets/ {
        expires 30d;
        add_header Cache-Control "public";
        try_files \$uri =404;
    }
${API_PROXY_BLOCK}

    # Expo Router static HTML routes & SPA fallback
    location / {
        try_files \$uri \$uri.html \$uri/ /index.html;
    }
}
EOF
