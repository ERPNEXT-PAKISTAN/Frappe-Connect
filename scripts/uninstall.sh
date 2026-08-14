#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=lib.sh
source "$ROOT/scripts/lib.sh"

echo "Frappe-Connect uninstall"
echo "This will NOT remove ERPNext, n8n, WAHA, Ollama, Nginx, MariaDB, or Bench Redis."
echo
echo "Remove application containers only? Data volume is kept unless you opt in."
read -r -p "Stop and remove Frappe-Connect containers? [y/N] " app
read -r -p "Also remove the dedicated PostgreSQL volume (DESTROYS DATA)? [y/N] " db
read -r -p "Remove .env configuration? [y/N] " cfg

if [[ "${app:-}" =~ ^[Yy]$ ]]; then
  if [[ "${db:-}" =~ ^[Yy]$ ]]; then
    compose down
    docker volume rm frappe-connect-postgres-data 2>/dev/null || true
    echo "Containers and postgres volume removed."
  else
    compose down
    echo "Containers removed. Volume frappe-connect-postgres-data kept."
  fi
fi

if [[ "${cfg:-}" =~ ^[Yy]$ ]]; then
  rm -f "$ROOT/.env"
  echo "Removed .env"
fi

echo "Done. Project files in $ROOT were not deleted."
