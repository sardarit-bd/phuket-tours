#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="/var/www/phuket-tours-staging"
APP_NAME="phuket-tours-staging"
PORT="3003"

cd "$APP_DIR"

# Preserve VPS-specific environment settings before Git synchronization.
if [ -f .env.production ] && [ ! -f .env.production.local ]; then
  cp .env.production .env.production.local
  chmod 600 .env.production.local
fi

echo "==> Fetching latest main branch"
git fetch origin main
git reset --hard origin/main

echo "==> Installing dependencies"
npm ci

echo "==> Validating public website base URL before build"
RESOLVED_PUBLIC_URL="${NEXT_PUBLIC_SITE_URL:-${NEXT_PUBLIC_APP_URL:-}}"
if [ -z "$RESOLVED_PUBLIC_URL" ] && [ -f .env.production.local ]; then
  RESOLVED_PUBLIC_URL="$(grep -E '^NEXT_PUBLIC_(SITE|APP)_URL=' .env.production.local | tail -n 1 | cut -d '=' -f2- | tr -d '"' | tr -d "'" | xargs || true)"
fi

if [ -z "$RESOLVED_PUBLIC_URL" ]; then
  echo "ERROR: NEXT_PUBLIC_APP_URL or NEXT_PUBLIC_SITE_URL must be configured before building."
  exit 1
fi

if echo "$RESOLVED_PUBLIC_URL" | grep -Eq '^https?://([0-9]{1,3}\.){3}[0-9]{1,3}(:[0-9]+)?(/|$)'; then
  echo "ERROR: Public website base URL cannot be a raw IP address ($RESOLVED_PUBLIC_URL). Configure a valid domain."
  exit 1
fi

echo "==> Inspecting deployment user and .next ownership"
DEPLOY_USER="$(id -un)"
DEPLOY_GROUP="$(id -gn)"
echo "Deploy user: ${DEPLOY_USER}:${DEPLOY_GROUP}"
if pgrep -f "next build" >/dev/null 2>&1; then
  echo "ERROR: Another Next.js build process is already running; aborting to avoid cache corruption."
  exit 1
fi
if [ -d .next ]; then
  ls -ld .next .next/server/route-cache 2>/dev/null || true
  if [ ! -w .next ] || [ -n "$(find .next ! -user "$DEPLOY_USER" -print -quit 2>/dev/null || true)" ]; then
    echo "==> Fixing .next ownership for ${DEPLOY_USER}:${DEPLOY_GROUP}"
    if ! chown -R "${DEPLOY_USER}:${DEPLOY_GROUP}" .next 2>/dev/null; then
      sudo -n chown -R "${DEPLOY_USER}:${DEPLOY_GROUP}" .next
    fi
    chmod -R u+rwX .next
  fi
fi

export NEXT_PUBLIC_APP_URL="$RESOLVED_PUBLIC_URL"
echo "==> Building application with NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL"
npm run build

echo "==> Restarting staging"
if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
  pm2 restart "$APP_NAME"
else
  pm2 start node_modules/next/dist/bin/next \
    --name "$APP_NAME" \
    -- start -H 127.0.0.1 -p "$PORT"
fi

pm2 save

echo "==> Checking staging health"
for attempt in {1..10}; do
  if curl --fail --silent "http://127.0.0.1:${PORT}/" >/dev/null; then
    echo "Deployment successful: HTTP 200"
    exit 0
  fi
  sleep 2
done

echo "ERROR: Staging health check failed"
exit 1
