#!/usr/bin/env bash
# Fix sentinel-api-db and attach Fly Postgres to sentinel-api.
# Run from project root. Requires: fly CLI, fly auth login, sentinel-api app exists.
# See FLY_POSTGRES_SETUP.md for details.

set -e

APP_NAME="sentinel-api"
DB_APP_NAME="sentinel-api-db"
REGION="iad"
VOLUME_SIZE=10
VM_SIZE="shared-cpu-1x"

echo "🔧 Fly Postgres setup: $DB_APP_NAME -> $APP_NAME"
echo ""

if ! command -v fly &> /dev/null; then
  echo "❌ Fly CLI not found. Install: https://fly.io/docs/hands-on/install-flyctl/"
  exit 1
fi

echo "📋 Destroying existing $DB_APP_NAME (if any)..."
fly apps destroy "$DB_APP_NAME" --yes || true
echo ""

echo "🐘 Creating Postgres cluster: $DB_APP_NAME (region=$REGION, volume=${VOLUME_SIZE}GB)..."
fly postgres create \
  --name "$DB_APP_NAME" \
  --region "$REGION" \
  --volume-size "$VOLUME_SIZE" \
  --vm-size "$VM_SIZE" \
  --initial-cluster-size 1

echo ""
echo "🔗 Attaching Postgres to $APP_NAME (database=sentinel, DATABASE_URL)..."
fly postgres attach "$DB_APP_NAME" \
  --app "$APP_NAME" \
  --database-name sentinel \
  --variable-name DATABASE_URL \
  --yes

echo ""
echo "✅ Done. $APP_NAME now has DATABASE_URL secret from $DB_APP_NAME."
echo ""
echo "Next: run migrations and seed."
echo "  Option 1 – Get DATABASE_URL: fly ssh console -a $APP_NAME -C 'printenv DATABASE_URL'"
echo "  Then: DATABASE_URL=\"<paste>\" npm run db:migrate && npm run db:seed"
echo ""
echo "  Option 2 – SSH and run in app:"
echo "    fly ssh console -a $APP_NAME"
echo "    cd /app && node server/db/migrate.js && node server/db/seed.js"
echo "    exit"
echo ""
