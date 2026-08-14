#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=lib.sh
source "$ROOT/scripts/lib.sh"

echo "Frappe-Connect update (Phase 1 skeleton)"
echo "This script will not modify ERPNext, n8n, WAHA, Nginx, or MariaDB."
echo
"$ROOT/scripts/version.sh"
echo
echo "Intended steps:"
echo "  1. pre-flight checks"
echo "  2. backup database + config"
echo "  3. update code"
echo "  4. update dependencies"
echo "  5. run migrations"
echo "  6. restart"
echo "  7. health check"
echo
echo "Running conservative Docker path if compose is available."

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker not found. Native update path is documented in UPDATE.md."
  exit 1
fi

"$ROOT/scripts/backup.sh"
if [[ -d "$ROOT/.git" ]]; then
  git -C "$ROOT" fetch --all --tags || true
  echo "Code fetch attempted. Review changes before pulling in production."
fi
compose build
compose up -d
compose exec -T frappe-connect node packages/database/dist/migrate.js || true
sleep 3
if curl -fsS --max-time 8 http://127.0.0.1:8080/api/v1/health >/dev/null; then
  echo "Health check passed."
else
  echo "Health check failed. See UPDATE.md for rollback guidance. No automatic destructive rollback was performed." >&2
  exit 1
fi
