#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=lib.sh
source "$ROOT/scripts/lib.sh"
load_env_if_present

STAMP="$(date +%Y%m%d-%H%M%S)"
DEST="${1:-$ROOT/backups/frappe-connect-$STAMP}"
mkdir -p "$DEST"
chmod 700 "$DEST"

echo "Backing up Frappe-Connect to $DEST"

if compose ps frappe-connect-postgres >/dev/null 2>&1; then
  compose exec -T frappe-connect-postgres pg_dump -U "${POSTGRES_USER:-frappe_connect}" "${POSTGRES_DB:-frappe_connect}" > "$DEST/database.sql"
  chmod 600 "$DEST/database.sql"
else
  echo "Postgres container not running; skipped database dump." >&2
fi

if [[ -f "$ROOT/.env" ]]; then
  umask 077
  cp "$ROOT/.env" "$DEST/env"
  chmod 600 "$DEST/env"
fi

if [[ -d "$ROOT/packages/database/drizzle" ]]; then
  cp -a "$ROOT/packages/database/drizzle" "$DEST/migrations"
fi

printf '%s\n' "version=$(node -p "require('$ROOT/package.json').version" 2>/dev/null || echo 0.1.0)" > "$DEST/manifest.txt"
echo "created=$STAMP" >> "$DEST/manifest.txt"
echo "Backup complete. Secret files are mode 600. Do not copy backups into git."
echo "$DEST"
