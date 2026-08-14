# Backup

```bash
sudo ./scripts/backup.sh
```

Creates a timestamped directory under `backups/` (gitignored) with:

- PostgreSQL dump
- `.env` (mode 600)
- migration files
- manifest (version only)

Secrets stay in the backup directory. Do not copy backups into git or tickets.

```bash
sudo ./scripts/restore.sh /path/to/backup
```

Requires typing `RESTORE`. Does not touch ERPNext or n8n.
