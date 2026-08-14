#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=lib.sh
source "$ROOT/scripts/lib.sh"

NON_INTERACTIVE=0
MODE=""

usage() {
  cat <<'EOF'
Usage: sudo ./scripts/install.sh [--mode docker|native|custom] [--non-interactive]

Frappe-Connect installer (Phase 1 architecture).

It may DETECT Docker, ERPNext, n8n, WAHA, Ollama, Tesseract, PostgreSQL,
Redis, and Nginx. Detection never enables those integrations and never
modifies detected services.

This installer will not edit:
  ERPNext, Bench, MariaDB, Bench Redis, Supervisor,
  existing Nginx vhosts, /home/frappe/n8n/docker-compose.yml,
  WAHA, n8n, or Ollama.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --mode) MODE="${2:-}"; shift 2 ;;
    --non-interactive) NON_INTERACTIVE=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown argument: $1" >&2; usage; exit 1 ;;
  esac
done

echo "Frappe-Connect installer"
echo "========================"
echo "OS: $(. /etc/os-release 2>/dev/null; echo "${PRETTY_NAME:-unknown}")"
echo "RAM: $(free -h | awk '/Mem:/{print $2}')"
echo "Disk free: $(df -h / | awk 'NR==2{print $4}')"
echo

echo "Detection (read-only)"
command -v docker >/dev/null && echo "  Docker: $(docker --version)" || echo "  Docker: not found"
docker compose version >/dev/null 2>&1 && echo "  Compose: $(docker compose version)" || echo "  Compose: not found"
command -v node >/dev/null && echo "  Node: $(node -v)" || echo "  Node: not found"
command -v psql >/dev/null && echo "  PostgreSQL client: $(psql --version)" || echo "  PostgreSQL client: not found"
command -v nginx >/dev/null && echo "  Nginx: present" || echo "  Nginx: not found"
command -v ollama >/dev/null && echo "  Ollama: present (will NOT be enabled)" || echo "  Ollama: not found"
command -v tesseract >/dev/null && echo "  Tesseract: present (will NOT be enabled)" || echo "  Tesseract: not found"
if command -v docker >/dev/null; then
  docker ps --format '{{.Names}}' 2>/dev/null | grep -qx n8n-n8n-1 && echo "  n8n: detected (will NOT be enabled or modified)"
  docker ps --format '{{.Names}}' 2>/dev/null | grep -qx n8n-waha-1 && echo "  WAHA: detected (will NOT be enabled or modified)"
fi
if [[ -d /home/frappe/frappe-bench/sites ]]; then
  echo "  ERPNext bench detected at /home/frappe/frappe-bench (not modified)"
fi
echo

if [[ -z "$MODE" ]]; then
  if [[ "$NON_INTERACTIVE" -eq 1 ]]; then
    MODE=docker
  else
    echo "Installation mode:"
    echo "  1) Docker (recommended on this host)"
    echo "  2) Native Ubuntu"
    echo "  3) Existing/custom infrastructure"
    read -r -p "Choose [1]: " choice
    case "${choice:-1}" in
      2) MODE=native ;;
      3) MODE=custom ;;
      *) MODE=docker ;;
    esac
  fi
fi

echo "Selected mode: $MODE"

if [[ ! -f "$ROOT/.env" ]]; then
  cp "$ROOT/.env.example" "$ROOT/.env"
  python3 - <<'PY'
import secrets, pathlib, re
path = pathlib.Path(".env")
text = path.read_text()
enc = secrets.token_hex(32)
sess = secrets.token_hex(32)
pw = secrets.token_urlsafe(24)
def set_key(src, key, value):
    pattern = re.compile(rf"^{key}=.*$", re.M)
    if pattern.search(src):
        return pattern.sub(f"{key}={value}", src, count=1)
    return src + f"\n{key}={value}\n"
text = set_key(text, "FRAPPE_CONNECT_ENCRYPTION_KEY", enc)
text = set_key(text, "SESSION_SECRET", sess)
text = set_key(text, "POSTGRES_PASSWORD", pw)
text = set_key(text, "DATABASE_URL", f"postgres://frappe_connect:{pw}@frappe-connect-postgres:5432/frappe_connect")
path.write_text(text)
path.chmod(0o600)
print("Wrote .env with generated secrets (values not printed).")
PY
else
  echo ".env already exists; leaving it unchanged."
fi

case "$MODE" in
  docker)
    if ! command -v docker >/dev/null; then
      echo "Docker is not installed. Install Docker Engine, then re-run." >&2
      echo "This installer does not replace or install Docker automatically." >&2
      exit 1
    fi
    echo "Starting Frappe-Connect + dedicated PostgreSQL only..."
    compose up -d --build
    echo "Waiting for health..."
    for _ in $(seq 1 30); do
      if curl -fsS --max-time 3 http://127.0.0.1:8080/api/v1/health >/dev/null 2>&1; then
        echo "Health check passed."
        "$ROOT/scripts/status.sh"
        exit 0
      fi
      sleep 2
    done
    echo "Service started but health check did not pass yet. Run ./scripts/diagnose.sh" >&2
    exit 1
    ;;
  native)
    echo "Native Ubuntu install is documented in INSTALL.md."
    echo "Phase 1 does not install systemd units or apt PostgreSQL automatically on this server."
    echo "Use Docker mode here, or follow INSTALL.md on a dedicated host."
    exit 0
    ;;
  custom)
    echo "Custom mode: create .env, point DATABASE_URL at your PostgreSQL, then:"
    echo "  npm ci && npm run build && npm run db:migrate && npm start"
    exit 0
    ;;
esac
