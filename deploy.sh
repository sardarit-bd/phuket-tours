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
  ls -ld . .next .next/server .next/server/route-cache 2>/dev/null || true
  NON_OWNED="$(find .next ! -user "$DEPLOY_USER" -print -quit 2>/dev/null || true)"
  STAMP="$(date +%Y%m%d%H%M%S)"
  if [ ! -w .next ] || [ -n "$NON_OWNED" ]; then
    echo "==> Detected non-${DEPLOY_USER}-owned artifact inside .next: ${NON_OWNED:-.next}"
    if [ -w . ]; then
      BACKUP_DIR=".next-stale-backup-${STAMP}"
      echo "==> Moving stale .next to ${BACKUP_DIR} (passwordless, no deletion of root-owned files)"
      mv .next "$BACKUP_DIR"
    elif [ -d .next/server/route-cache ] && [ -w .next/server ]; then
      BACKUP_DIR=".next/server/route-cache.stale-${STAMP}"
      echo "==> Renaming stale .next/server/route-cache to ${BACKUP_DIR}"
      mv .next/server/route-cache "$BACKUP_DIR"
      mkdir -p .next/server/route-cache
    else
      echo "ERROR: Cannot recover ${NON_OWNED:-.next} without root privileges (parent directory not writable by ${DEPLOY_USER})."
      echo "Administrator action required: sudo chown -R ${DEPLOY_USER}:${DEPLOY_GROUP} ${APP_DIR}/.next"
      exit 1
    fi
  elif [ -w . ]; then
    # Move previous deploy-owned .next aside before building so stale HTML/CSS hashes cannot mix with the new build.
    PREV_DIR=".next-prev-${STAMP}"
    echo "==> Moving previous .next to ${PREV_DIR} for a clean production build"
    mv .next "$PREV_DIR"
  fi
fi

export NEXT_PUBLIC_APP_URL="$RESOLVED_PUBLIC_URL"
echo "==> Building application with NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL"
npm run build

echo "==> Verifying compiled CSS artifacts exist in .next/static/css"
if ! ls .next/static/css/*.css >/dev/null 2>&1; then
  echo "ERROR: No compiled CSS files found in .next/static/css after build."
  exit 1
fi

echo "==> Restarting staging cleanly against new .next build"
if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
  pm2 stop "$APP_NAME" || true
fi

echo "==> Inspecting port ${PORT} after stopping ${APP_NAME}"
ss -tlnp "sport = :${PORT}" 2>/dev/null || netstat -tlnp 2>/dev/null | grep ":${PORT} " || true
STALE_PIDS="$(ss -tlnp "sport = :${PORT}" 2>/dev/null | grep -oE 'pid=[0-9]+' | cut -d= -f2 | sort -u || true)"
if [ -z "$STALE_PIDS" ] && command -v lsof >/dev/null 2>&1; then
  STALE_PIDS="$(lsof -tiTCP:${PORT} -sTCP:LISTEN 2>/dev/null | sort -u || true)"
fi

if [ -n "$STALE_PIDS" ]; then
  echo "==> Port ${PORT} is still occupied after stopping ${APP_NAME}. Inspecting PID(s): ${STALE_PIDS}"
  for pid in $STALE_PIDS; do
    PROC_USER="$(ps -o user= -p "$pid" 2>/dev/null | xargs || echo "unknown")"
    PROC_CMD="$(ps -o args= -p "$pid" 2>/dev/null || echo "unknown")"
    echo "    PID=${pid} USER=${PROC_USER} CMD=${PROC_CMD}"
    if ! echo "$PROC_CMD" | grep -qE '(next-server|next/dist/bin/next|phuket-tours)'; then
      echo "ERROR: Port ${PORT} is held by an unrelated process (PID=${pid}, USER=${PROC_USER}). Refusing to kill."
      exit 1
    fi
    if [ "$PROC_USER" = "$DEPLOY_USER" ]; then
      echo "==> Stopping stale ${DEPLOY_USER}-owned Next.js process PID=${pid}"
      kill "$pid" 2>/dev/null || true
      sleep 2
      if kill -0 "$pid" 2>/dev/null; then
        kill -9 "$pid" 2>/dev/null || true
        sleep 1
      fi
    elif sudo -n true 2>/dev/null; then
      echo "==> Stopping stale ${PROC_USER}-owned Next.js process PID=${pid} via passwordless sudo"
      sudo -n pm2 delete "$APP_NAME" 2>/dev/null || true
      sudo -n kill "$pid" 2>/dev/null || true
      sleep 2
      if sudo -n kill -0 "$pid" 2>/dev/null; then
        sudo -n kill -9 "$pid" 2>/dev/null || true
        sleep 1
      fi
    else
      echo "ERROR: Port ${PORT} is held by stale ${PROC_USER}-owned Next.js process (PID=${pid}), and sudo requires a password."
      echo "Administrator action required on VPS:"
      echo "  sudo pm2 delete ${APP_NAME} 2>/dev/null || true"
      echo "  sudo kill ${pid}"
      echo "  sudo -u ${DEPLOY_USER} bash -lc 'cd ${APP_DIR} && NEXT_PUBLIC_APP_URL=\"${NEXT_PUBLIC_APP_URL}\" bash ./deploy.sh'"
      exit 1
    fi
  done
  REMAINING="$(ss -tlnp "sport = :${PORT}" 2>/dev/null | grep -oE 'pid=[0-9]+' | cut -d= -f2 | sort -u || true)"
  if [ -n "$REMAINING" ]; then
    echo "ERROR: Port ${PORT} is still occupied by PID(s): ${REMAINING}"
    exit 1
  fi
  echo "==> Confirmed port ${PORT} is now free"
fi

if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
  pm2 restart "$APP_NAME" --update-env
else
  pm2 start node_modules/next/dist/bin/next \
    --name "$APP_NAME" \
    -- start -H 127.0.0.1 -p "$PORT"
fi

pm2 save
pm2 list

# Clean up previous deploy-owned .next-prev-* directories after restart
for old_dir in .next-prev-*; do
  if [ -d "$old_dir" ] && [ -z "$(find "$old_dir" ! -user "$DEPLOY_USER" -print -quit 2>/dev/null || true)" ]; then
    rm -rf "$old_dir"
  fi
done

echo "==> Checking staging health and static CSS/JS assets"
HEALTH_OK=0
for attempt in {1..10}; do
  if curl --fail --silent "http://127.0.0.1:${PORT}/" >/dev/null; then
    HEALTH_OK=1
    break
  fi
  sleep 2
done

if [ "$HEALTH_OK" -ne 1 ]; then
  echo "ERROR: Staging health check failed (HTTP error on /)"
  pm2 logs "$APP_NAME" --lines 30 --nostream || true
  exit 1
fi

for route in "/" "/dashboard/admin"; do
  HTML="$(curl --fail --silent "http://127.0.0.1:${PORT}${route}")"
  ASSETS="$(echo "$HTML" | grep -oE '/_next/static/(css|chunks)/[^"'\'' \\]+' | sort -u || true)"
  if [ -z "$ASSETS" ]; then
    echo "ERROR: No /_next/static assets found in ${route} HTML"
    exit 1
  fi
  while IFS= read -r asset; do
    [ -z "$asset" ] && continue
    STATUS="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}${asset}")"
    if [ "$STATUS" != "200" ]; then
      echo "ERROR: Static asset ${asset} referenced by ${route} returned HTTP ${STATUS}"
      pm2 logs "$APP_NAME" --lines 20 --nostream || true
      exit 1
    fi
  done <<< "$ASSETS"
done

echo "Deployment successful: HTTP 200 on HTML and all referenced CSS/JS assets"
exit 0
