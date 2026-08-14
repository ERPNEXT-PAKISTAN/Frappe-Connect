<p align="center">
  <img src="docs/assets/logo.svg" width="88" height="88" alt="Frappe-Connect logo" />
</p>

# Frappe-Connect

**Unified Messaging, Notifications, Automation & Integration Gateway for Frappe/ERPNext**

WhatsApp • Telegram • Firebase • Email • Slack • Discord • n8n • Webhooks • AI • OCR

Frappe-Connect connects ERPNext to messaging and automation systems through a **small mandatory core**. Optional integrations are never required to install or run the application.

![status](https://img.shields.io/badge/status-phase%205%20erpnext-0b5cab)
![erpnext](https://img.shields.io/badge/ERPNext-v16-2490ef)
![docker](https://img.shields.io/badge/docker-supported-2496ed)
![license](https://img.shields.io/badge/license-undecided-lightgrey)

CI badges are not shown yet. The workflow exists; it is not claimed as passing on a public repository.

---

## Quick start

There is a public clone URL:

```bash
git clone https://github.com/ERPNEXT-PAKISTAN/Frappe-Connect.git frappe-connect
cd frappe-connect
cp .env.example .env   # installer/scripts generate secrets; do not commit .env
docker compose up -d
docker compose ps
```

On this server the working copy is `/home/frappe/frappe-connect`.

Then open:

```text
http://127.0.0.1:8080
```

Health:

```bash
curl http://127.0.0.1:8080/api/v1/health
```

Port **8080** is bound to **127.0.0.1** so the API is not published on the LAN. Nginx is not modified. To reach the UI from another machine later, either SSH-tunnel or add a **new** Nginx server block (never overwrite ERPNext vhosts).

On first open, create a Frappe-Connect administrator. Optional integrations stay disabled unless you select them. Enable ERPNext in Settings, save a dedicated API user key, then use Test Connection. Core health does not poll ERPNext.

---

## You do not need optional services

You do **NOT** need:

- n8n
- WAHA
- Ollama
- OCR
- Telegram
- Firebase
- Slack
- Discord

to install Frappe-Connect.

The minimum useful ERP setup is:

```text
ERPNext
+
Frappe-Connect
+
PostgreSQL
```

| Feature                | Required?              | Package / service      |
| ---------------------- | ---------------------: | ---------------------- |
| Frappe-Connect         |                    Yes | App + PostgreSQL       |
| ERPNext                |   Expected integration | Existing ERPNext       |
| n8n                    |                     No | n8n                    |
| WAHA                   |                     No | WAHA                   |
| Telegram               |                     No | Telegram Bot API       |
| Firebase               |                     No | Firebase credentials   |
| Slack                  |                     No | Slack API / webhook    |
| Discord                |                     No | Discord webhook / bot  |
| AI API                 |                     No | API credentials        |
| Ollama                 |                     No | Ollama                 |
| OCR                    |                     No | Tesseract              |
| Redis                  |                     No | Redis                  |
| SMTP                   |                     No | Mail server            |

n8n is optional. WAHA is optional. Ollama is optional. OCR is optional. Telegram is optional. Firebase is optional. Slack is optional. Discord is optional.

---

## Architecture

```text
                      ERPNext
                         │
                  API / Webhooks
                         │
                         ▼
                  Frappe-Connect
                         │
       ┌─────────────────┼───────────────────┐
       │                 │                   │
       ▼                 ▼                   ▼
   Messaging         Automation          AI / OCR
       │                 │               (optional)
       │                n8n
       │             (optional)
 ┌─────┼────────┬────────┬────────┬─────────────┐
 ▼     ▼        ▼        ▼        ▼             ▼
WA   Telegram Firebase  Slack   Discord       Email
│
├── WAHA                 (optional, unofficial)
├── whatsapp-web.js      (optional, unofficial)
└── Meta Cloud API       (optional, official)
```

### WhatsApp providers

| Provider          | Type         | Cost model     | Status      | Notes                                      |
| ----------------- | ------------ | -------------- | ----------- | ------------------------------------------ |
| WAHA              | Self-hosted  | No Meta API fee | Planned     | Unofficial WhatsApp automation             |
| whatsapp-web.js   | Self-hosted  | No Meta API fee | Planned     | Unofficial; browser session                |
| Meta Cloud API    | Official API | Meta pricing    | Planned     | Recommended for production WhatsApp        |

WAHA and whatsapp-web.js are **unofficial** approaches. They can break or violate WhatsApp terms. Prefer Meta Cloud API when an official channel is required.

---

## Features (now vs later)

| Capability              | Status |
| ----------------------- | ------- |
| ERPNext Test Connection | **Yes** (when enabled) |
| Unified Inbox           | Planned |
| WhatsApp                | Planned |
| Telegram                | Planned |
| Firebase Push           | Planned |
| Email                   | Planned |
| Slack                   | Planned |
| Discord                 | Planned |
| Webhooks                | Planned |
| n8n                     | Optional, later |
| AI                      | Optional, later |
| OCR                     | Optional, later |
| Dashboard + health API  | **Yes** |
| PostgreSQL + migrations | **Yes** |
| Docker core stack       | **Yes** |

---

## Example setups

**Small:** ERPNext + Frappe-Connect + PostgreSQL  
**Messaging:** + WAHA and/or Telegram  
**Automation:** + n8n + WAHA + Firebase  
**Advanced:** + Slack, Discord, Ollama, Tesseract — all still optional

---

## Resource recommendations

| Workload                         | Guidance        |
| -------------------------------- | --------------- |
| Base Frappe-Connect              | 4 GB RAM minimum, 8 GB+ recommended |
| With WAHA                        | 8 GB+ recommended |
| With small Ollama models         | 16 GB+ preferred |
| Large AI models                  | Dedicated machine / GPU recommended |

This host already runs ERPNext, n8n, WAHA, and Ollama. Keep Frappe-Connect lightweight. Do not treat Ollama as a minimum requirement.

---

## Updating Frappe-Connect

Do not delete and reinstall.

```bash
cd /home/frappe/frappe-connect
sudo ./scripts/update.sh
```

That process is designed to: pre-flight, backup, update code, update dependencies, run migrations, restart, health check. See [UPDATE.md](UPDATE.md).

Manual Docker reminder (the script is preferred so backups/migrations are not skipped):

```bash
cd /home/frappe/frappe-connect
git pull
docker compose pull
docker compose up -d
docker compose exec frappe-connect node packages/database/dist/migrate.js
```

---

## Service commands

Docker:

```bash
docker compose ps
docker compose logs -f
docker compose restart
docker compose stop
docker compose start
```

Native (future; not installed on this server in Phase 1):

```bash
sudo systemctl status frappe-connect
sudo systemctl restart frappe-connect
sudo systemctl status frappe-connect-worker
journalctl -u frappe-connect -f
```

---

## Configuration

Copy `.env.example` to `.env`. Core variables: `APP_URL`, `APP_PORT`, `DATABASE_URL`, `FRAPPE_CONNECT_ENCRYPTION_KEY`, `SESSION_SECRET`.

Optional `*_ENABLED` flags default to `false`. Credentials for disabled providers are not required.

Never commit `.env`. Never log API keys. See [SECURITY.md](SECURITY.md).

---

## Documentation

| Document | Topic |
| -------- | ----- |
| [INSTALL.md](INSTALL.md) | Docker and native install |
| [UPDATE.md](UPDATE.md) | Updates and rollback |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Modules and deployment modes |
| [SECURITY.md](SECURITY.md) | Secrets, encryption, threat notes |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Local development |
| [docs/BACKUP.md](docs/BACKUP.md) | Backup / restore |
| [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Common failures |
| [docs/ERPNEXT.md](docs/ERPNEXT.md) | ERPNext (Phase 5) |
| [docs/WHATSAPP.md](docs/WHATSAPP.md) | WhatsApp providers |
| [docs/INVOICE_WHATSAPP.md](docs/INVOICE_WHATSAPP.md) | Host: invoice submit → WAHA (n8n) |
| [docs/N8N.md](docs/N8N.md) | n8n (optional) |
| [LICENSE-TODO.md](LICENSE-TODO.md) | License not chosen yet |

---

## Development

```bash
cd /home/frappe/frappe-connect
cp .env.example .env
npm install
npm run lint
npm run typecheck
npm test
npm run build
```

`npm run dev` starts the API and Vite UI. PostgreSQL still needs to be reachable (`docker compose up -d frappe-connect-postgres` after publishing it locally, or a custom `DATABASE_URL`).

---

## Security

- Do not run the app as root
- Dedicated PostgreSQL — do not reuse ERPNext MariaDB or Redis
- AES-256-GCM for provider secrets; master key is not stored in the database
- Disabled providers are not polled and cannot fail core health

---

## License

License is **not selected**. See [LICENSE-TODO.md](LICENSE-TODO.md).
