# Architecture

Frappe-Connect is a **separate** Node.js application. It is not a Frappe app and is not installed into a bench.

## Stack (Phase 1)

| Layer     | Choice                         | Why |
| --------- | ------------------------------ | --- |
| API       | Fastify + TypeScript + Zod     | Small, fast, explicit validation |
| Web       | React + Vite                   | Light SPA, no Next.js runtime |
| Database  | PostgreSQL 16 + Drizzle schema | Dedicated DB, SQL migrations |
| Queue     | PostgreSQL `jobs` table        | No Redis/Kafka/RabbitMQ required |
| Secrets   | AES-256-GCM                    | Authenticated encryption |

NestJS, Next.js, Redis, Elasticsearch, and message brokers are out of the mandatory core.

## Modules

```text
apps/api        HTTP API, health, static UI
apps/web        Dashboard shell
apps/worker     Queue consumer (not in default Compose)
packages/shared Env, version, redaction
packages/security  Encryption
packages/database  Schema + migrations
packages/queue     Database-backed jobs
packages/providers Registry (ERPNext Test Connection; other connectors later)
packages/erpnext   HTTP client used only when ERPNext is enabled and tested
```

Optional providers load only when enabled. Phase 1 never starts Puppeteer, OCR, or AI clients.

## Deployment modes

| Mode   | Typical layout |
| ------ | -------------- |
| Native | App + PostgreSQL on Ubuntu |
| Docker | `frappe-connect` + `frappe-connect-postgres` |
| Mixed  | Native ERPNext; Frappe-Connect in Docker (this server) |
| Remote | Configurable URLs only; no assumed hostnames |

This server: **Mixed**. ERPNext stays on Bench. Frappe-Connect uses an isolated Compose project and network `frappe-connect`. It does **not** join `n8n_default`.

From Docker to native ERPNext later: `host.docker.internal` via `host-gateway`, or the LAN IP. Never assume `127.0.0.1` from inside a container.

## Health

`GET /api/v1/health` reports `app`, `database`, `version`, and provider flags. Disabled providers return `"disabled"` and are not contacted. They cannot fail overall health.

## Schema

Foundation tables: `users`, `sessions`, `settings`, `integration_settings`, `encrypted_secrets`, `health_events`, `audit_events`, `jobs`, `schema_migrations`.

Later phases add messaging tables without rewriting these.

## Feature flags

Environment flags (`N8N_ENABLED`, `WAHA_ENABLED`, …) bootstrap a new install. After the settings UI exists, `integration_settings` is the source of truth. Defaults are disabled.
