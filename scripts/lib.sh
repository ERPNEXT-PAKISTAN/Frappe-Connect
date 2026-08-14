#!/usr/bin/env bash
# Shared helpers for Frappe-Connect scripts.
# Never print secret values.

FC_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$FC_ROOT"

secret_key() {
  echo "$1" | grep -qiE 'KEY|SECRET|PASSWORD|TOKEN|PRIVATE|CREDENTIAL|DATABASE_URL'
}

load_env_if_present() {
  if [[ -f "$FC_ROOT/.env" ]]; then
    set -a
    # shellcheck disable=SC1091
    source "$FC_ROOT/.env"
    set +a
  fi
}

print_env_keys_redacted() {
  if [[ ! -f "$FC_ROOT/.env" ]]; then
    echo ".env: missing"
    return
  fi
  echo ".env keys (values redacted):"
  while IFS= read -r line; do
    [[ -z "$line" || "$line" =~ ^# ]] && continue
    local key="${line%%=*}"
    local val="${line#*=}"
    if secret_key "$key"; then
      if [[ -n "$val" ]]; then
        echo "  $key=***set***"
      else
        echo "  $key=***empty***"
      fi
    else
      echo "  $key=$val"
    fi
  done < "$FC_ROOT/.env"
}

require_not_root_message() {
  if [[ "${EUID:-$(id -u)}" -eq 0 ]]; then
    echo "Refusing to run the application as root. Use sudo only for install/update/backup wrappers."
  fi
}

compose() {
  if docker compose version >/dev/null 2>&1; then
    docker compose "$@"
  else
    echo "Docker Compose is required." >&2
    return 1
  fi
}
