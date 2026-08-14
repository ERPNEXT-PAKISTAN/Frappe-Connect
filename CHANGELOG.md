# Changelog

All notable changes to Frappe-Connect are recorded here. Versioning follows semver once tagged.

## 0.3.0 — 2026-08-15

### Added

- ERPNext connector: Test Connection when the integration is enabled
- Dedicated API user guidance; Administrator is not used
- Last-known ERPNext status on health (no live poll from `/api/v1/health`)

### Not in this release

- n8n / WAHA / Telegram / Firebase / AI / OCR live API calls
- Inbox, rules, and document posting

## 0.2.0 — 2026-08-15

### Added

- First-run wizard and administrator account
- Session cookie authentication (httpOnly)
- Settings UI for all integration flags
- Encrypted provider secret storage (AES-256-GCM); APIs never return plaintext
- Honest Test Connection: disabled providers are not polled; live connectors are still later phases

### Not in this release

- ERPNext / n8n / WAHA / messaging live API calls

## 0.1.0 — 2026-08-15

### Added

- Repository foundation (Fastify API, React/Vite shell, PostgreSQL, Drizzle schema)
- `GET /api/v1/health` and `GET /api/v1/status`
- AES-256-GCM secret helpers
- Database-backed job table (no Redis)
- Docker Compose core: `frappe-connect` + `frappe-connect-postgres` on network `frappe-connect`
- Install, update, backup, restore, status, diagnose, uninstall, version script skeletons
- Documentation for mixed deployment next to native ERPNext

### Not in this release

- ERPNext API connector, messaging providers, n8n, inbox, rules, AI, OCR
