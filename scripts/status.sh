#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=lib.sh
source "$ROOT/scripts/lib.sh"
load_env_if_present

echo "Frappe-Connect status"
echo "---------------------"
"$ROOT/scripts/version.sh"
echo

if command -v docker >/dev/null 2>&1; then
  echo "Docker services:"
  compose ps 2>/dev/null || echo "  compose not running"
else
  echo "Docker: not installed"
fi
echo

echo "Application:"
if curl -fsS --max-time 5 "${APP_URL:-http://127.0.0.1:8080}/api/v1/health" >/tmp/fc-health.json 2>/dev/null; then
  python3 - <<'PY'
import json
from pathlib import Path
data = json.loads(Path("/tmp/fc-health.json").read_text())
print(f"  overall: {data.get('status')}")
print(f"  app: {data.get('app')}")
print(f"  database: {data.get('database')}")
providers = data.get("providers") or {}
for name, state in providers.items():
    print(f"  {name}: {state}")
PY
else
  echo "  Application: not reachable on ${APP_URL:-http://127.0.0.1:8080}"
fi

echo
echo "Optional integrations (env flags, not live probes):"
for name in ERPNEXT_ENABLED N8N_ENABLED WAHA_ENABLED TELEGRAM_ENABLED FIREBASE_ENABLED SLACK_ENABLED DISCORD_ENABLED AI_ENABLED OCR_ENABLED; do
  val="${!name:-false}"
  if [[ "$val" == "true" ]]; then
    echo "  $name=true"
  else
    echo "  $name=disabled"
  fi
done
