# Security

## Principles

- Do not run the application as root
- Do not store credentials in git
- Do not log API secrets, tokens, private keys, or `FRAPPE_CONNECT_ENCRYPTION_KEY`
- Do not expose PostgreSQL or Redis on public interfaces
- Do not disable TLS verification globally
- Do not execute arbitrary template code
- Do not trust unsigned webhooks (later phases)
- Do not reuse ERPNext MariaDB or Bench Redis

## Encryption at rest

Provider secrets are encrypted with **AES-256-GCM**.

- Algorithm: `aes-256-gcm`
- Key: 32 bytes from `FRAPPE_CONNECT_ENCRYPTION_KEY` (64 hex chars preferred)
- Nonce: unique 12-byte IV per value
- Auth tag: stored with the ciphertext
- Key version: `v1:<keyVersion>:<iv>:<ciphertext>:<tag>` (base64url parts)

The master key is **never** stored in PostgreSQL. Rotation is possible by writing a new `keyVersion` and re-encrypting.

API responses must never include decrypted secrets. UI (later) shows `••••••••••••` and a Replace Secret action.

## Logging

Fastify logger redacts `DATABASE_URL`, encryption key, session secret, and `*token` / `*secret` / `*apiKey` paths.

`scripts/diagnose.sh` prints whether secret env keys are set, never their values.

## Network (this host)

- App published at `127.0.0.1:8080` only
- Postgres not published
- Compose network `frappe-connect` is isolated from `n8n_default`
- `extra_hosts: host.docker.internal:host-gateway` is present for later optional connectors

## ERPNext user (Phase 5)

Create a dedicated API user such as `frappe-connect@company.com`. Do not use Administrator.

## Reporting issues

Treat leaked `.env` or backups as a credential incident: rotate `FRAPPE_CONNECT_ENCRYPTION_KEY` only after a planned re-encrypt, and rotate database passwords.
