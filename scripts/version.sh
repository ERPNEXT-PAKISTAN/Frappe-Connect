#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=lib.sh
source "$ROOT/scripts/lib.sh"

VERSION="$(node -p "require('$ROOT/package.json').version" 2>/dev/null || echo "0.1.0")"
SCHEMA="1"
NODE_V="$(node -v 2>/dev/null || echo unknown)"
DEPLOYMENT="unknown"
if [[ -f "$ROOT/.env" ]]; then
  load_env_if_present
  DEPLOYMENT="${DEPLOYMENT_MODE:-unknown}"
fi

echo "Frappe-Connect: $VERSION"
echo "Database Schema: $SCHEMA"
echo "Node: $NODE_V"
echo "Deployment: $DEPLOYMENT"
echo "Path: $ROOT"
