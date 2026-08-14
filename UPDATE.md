# Update

Supported command:

```bash
cd /home/frappe/frappe-connect
sudo ./scripts/update.sh
```

Do **not** delete the install and start over.

## What the updater is designed to do

1. Pre-flight (compose/git present)
2. Backup database and `.env`
3. Update code (`git fetch`; production should pin a release)
4. Rebuild / update dependencies
5. Run migrations
6. Restart
7. Health check `GET /api/v1/health`

Phase 1 script is conservative: it backups, rebuilds this Compose project, migrates, and health-checks. It does **not** perform automatic destructive rollback.

## If health check fails

```bash
docker compose logs frappe-connect
./scripts/diagnose.sh
```

Restore the last backup with `sudo ./scripts/restore.sh <backup-dir>` (requires typing `RESTORE`). Automatic native↔Docker conversion is not provided.

## Native path (future)

```text
backup → git pull → npm ci → npm run build → npm run db:migrate → restart systemd → health
```

Not installed on this server in Phase 1.
