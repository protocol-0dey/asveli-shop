#!/usr/bin/env bash
# ASVELI — install the admin on a fresh Ubuntu server as a systemd service.
# Usage (as user admin):  bash ~/asveli-shop/ops/setup-server.sh [path/to/restored.db]
# - Makes backend/.env with NEW secrets if it does not exist (never prints them).
# - Copies the restored database to backend/data/asveli.db if there is none yet.
# - Runs the tests, installs and starts the service "asveli", checks /api/health.
# Safe to run again: it never overwrites an existing .env or database.
set -euo pipefail
APP="$HOME/asveli-shop/backend"
DB_SRC="${1:-}"
cd "$APP"

echo "== node: $(node -v)"
npm ci --no-audit --no-fund

if [ ! -f .env ]; then
  rnd() { node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"; }
  umask 077
  cat > .env <<EOF
NODE_ENV=production
PORT=3000
ADMIN_PORT=3001
PUBLIC_BASE_URL=https://api.asveli.com
SESSION_SECRET=$(rnd)
DATA_ENCRYPTION_KEY=$(rnd)
REQUIRE_2FA=1
PLATFORM_CURRENCY=PLN
ALLOWED_ORIGINS=https://asveli.pl,https://asveli.eu,https://asveli.com,https://asveli.shop
STORE_ORIGINS=https://asveli.com,https://www.asveli.com
SITES=asveli.pl,asveli.eu,asveli.com,asveli.shop
STORAGE_DRIVER=local
AI_PROVIDER=mock
EOF
  chmod 600 .env
  echo "== created backend/.env with new secrets (back it up to a safe place; not to git)"
else
  echo "== backend/.env exists, kept"
fi

mkdir -p data
if [ ! -f data/asveli.db ]; then
  if [ -n "$DB_SRC" ]; then cp "$DB_SRC" data/asveli.db; echo "== database restored from $DB_SRC"
  else echo "== no database given: a new empty one will be created"; fi
else
  echo "== data/asveli.db exists, kept"
fi

echo "== tests"
npm test 2>&1 | tail -8

NODE_BIN="$(command -v node)"
sudo tee /etc/systemd/system/asveli.service >/dev/null <<EOF
[Unit]
Description=ASVELI admin and API
After=network-online.target
Wants=network-online.target

[Service]
User=$USER
WorkingDirectory=$APP
ExecStart=$NODE_BIN --env-file=$APP/.env src/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable asveli >/dev/null 2>&1
sudo systemctl restart asveli
sleep 4
systemctl --no-pager --lines=5 status asveli || true
echo "== health: $(curl -s localhost:3000/api/health || echo 'no answer')"
echo "== products: $(sqlite3 data/asveli.db 'select count(*) from m_products' 2>/dev/null || echo '?')"
