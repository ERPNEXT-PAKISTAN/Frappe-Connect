# Install

Frappe-Connect does **not** require n8n, WAHA, Ollama, OCR, Telegram, Firebase, Slack, or Discord.

Minimum:

```text
ERPNext (existing, for the ERP use case)
Frappe-Connect
PostgreSQL (dedicated)
```

## Requirements

**Minimum:** Ubuntu 22.04+ or equivalent, 2 CPU, 4 GB RAM, 10 GB disk.  
**Recommended:** 4+ CPU, 8+ GB RAM, 20+ GB disk.

Ollama is not a minimum requirement.

Base packages if you install anything on the host:

```bash
sudo apt update
sudo apt install -y ca-certificates curl wget git gnupg openssl build-essential
```

Do not replace the Node.js used by Frappe/Bench. Prefer Docker for Frappe-Connect on a Bench server.

## This server (inspected)

```text
Ubuntu 26.04
ERPNext native Bench at /home/frappe/frappe-bench
Existing n8n + WAHA Compose at /home/frappe/n8n
Native Ollama
No host PostgreSQL
```

Recommended: **Docker Frappe-Connect + dedicated PostgreSQL**. Do not modify those existing stacks.

```bash
cd /home/frappe/frappe-connect
cp .env.example .env
# generate FRAPPE_CONNECT_ENCRYPTION_KEY, SESSION_SECRET, POSTGRES_PASSWORD
docker compose up -d
curl http://127.0.0.1:8080/api/v1/health
```

Port **8080** is bound to loopback. That is enough to test on this workstation. Binding `0.0.0.0:8080` would expose the UI on the LAN without HTTPS; that tradeoff needs an explicit decision. Nginx is not changed in Phase 1.

Installer:

```bash
sudo ./scripts/install.sh --mode docker
```

Detection never enables n8n/WAHA/Ollama.

## Native Ubuntu (other servers)

Documented for portability; **not** applied on this host in Phase 1.

```bash
git clone <repository-url> frappe-connect
cd frappe-connect
npm ci
npm run build
npm run db:migrate
```

Use a `frappe-connect` system user and systemd units `frappe-connect.service` / `frappe-connect-worker.service`. Install PostgreSQL only if you did not supply an external database. Do not install Redis unless selected.

## Docker Compose profiles

Default `docker compose up -d` starts **only**:

- `frappe-connect`
- `frappe-connect-postgres`

No WAHA, n8n, Redis, Ollama, or Tesseract services.

## First run

1. Open `http://127.0.0.1:8080`
2. Confirm dashboard health
3. Leave optional providers disabled
4. ERPNext credentials wait for Phase 5

## HTTPS / Nginx

Do not overwrite existing ERPNext vhosts. If a reverse proxy is added later: new server block, `nginx -t`, then reload. Certificates can come from existing Nginx, Cloudflare, or Certbot — the installer does not obtain them automatically.
