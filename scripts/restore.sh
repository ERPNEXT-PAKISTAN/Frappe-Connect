#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=lib.sh
source "$ROOT/scripts/lib.sh"
load_env_if_present

BACKUP="${1:-}"
if [[ -z "$BACKUP" || ! -d "$BACKUP" ]]; then
  echo "Usage: sudo ./scripts/restore.sh /path/to/backup-dir" >&2
  exit 1
fi

echo "This will restore Frappe-Connect database/config from:"
echo "  $BACKUP"
echo "It will NOT modify ERPNext, n8n, WAHA, Nginx, or MariaDB."
read -r -p "Type RESTORE to continue: " confirm
if [[ "$confirm" != "RESTORE" ]]; then
  echo "Aborted."
  exit 1
fi

if [[ -f "$BACKUP/env" ]]; then
  umask 077
  cp "$BACKUP/env" "$ROOT/.env"
  chmod 600 "$ROOT/.env"
  echo "Restored .env (not printed)."
fi

if [[ -f "$BACKUP/database.sql" ]]; then
  compose exec -T frappe-connect-postgres psql -U "${POSTGRES_USER:-frappe_connect}" -d "${POSTGRES_DB:-frappe_connect}" < "$BACKUP/database.sql"
  echo "Database restore submitted."
else
  echo "No database.sql in backup."
fi
