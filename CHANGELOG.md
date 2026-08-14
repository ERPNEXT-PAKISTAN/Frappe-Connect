# Changelog

All notable changes to Frappe-Connect are recorded here. Versioning follows semver once tagged.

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
