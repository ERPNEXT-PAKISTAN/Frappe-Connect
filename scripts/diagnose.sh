#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=lib.sh
source "$ROOT/scripts/lib.sh"

echo "Frappe-Connect diagnostics (no secrets)"
echo "======================================="
"$ROOT/scripts/version.sh"
echo

echo "Host"
echo "----"
uname -a
echo "RAM:"
free -h | sed -n '1,2p'
echo "Disk:"
df -h / | sed -n '1,2p'
echo

echo "Docker"
echo "------"
if command -v docker >/dev/null 2>&1; then
  docker --version
  docker compose version 2>/dev/null || true
  compose ps 2>/dev/null || true
else
  echo "Docker not found"
fi
echo

echo "Ports (8080/5432)"
echo "-----------------"
ss -tln 2>/dev/null | grep -E ':8080|:5432' || echo "  8080/5432 not shown as listening (or ss unavailable)"
echo

echo "Configuration"
echo "-------------"
print_env_keys_redacted
echo

echo "Detected neighbouring services (read-only, not modified)"
echo "-------------------------------------------------------"
command -v nginx >/dev/null && echo "Nginx: $(nginx -v 2>&1)" || echo "Nginx: not found"
command -v ollama >/dev/null && echo "Ollama: $(ollama --version 2>/dev/null | head -1)" || echo "Ollama: not found"
command -v tesseract >/dev/null && echo "Tesseract: $(tesseract --version 2>&1 | head -1)" || echo "Tesseract: not found"
if command -v docker >/dev/null 2>&1; then
  docker ps --format '  {{.Names}} {{.Image}} {{.Ports}}' 2>/dev/null | grep -iE 'n8n|waha' || echo "  n8n/WAHA containers: none visible"
fi
echo
echo "This report never includes API keys, tokens, passwords, or encryption keys."
