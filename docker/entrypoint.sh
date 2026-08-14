#!/bin/sh
set -eu

if [ -z "${DATABASE_URL:-}" ]; then
  echo "Frappe-Connect cannot start: DATABASE_URL is required" >&2
  exit 1
fi

echo "Running database migrations..."
node packages/database/dist/migrate.js

echo "Starting Frappe-Connect API..."
exec node apps/api/dist/index.js
