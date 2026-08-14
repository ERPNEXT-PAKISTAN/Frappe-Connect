# Troubleshooting

| Symptom | Likely cause | What to try |
| ------- | ------------ | ----------- |
| Health database error | Postgres not healthy / bad `DATABASE_URL` | `docker compose ps`, `docker compose logs frappe-connect-postgres` |
| Port already in use | Something else on 8080 | `ss -tlnp \| grep 8080`; do not take ERPNext 8000 |
| Cannot reach ERPNext from Docker | `127.0.0.1` inside the container is not the host | Use `host.docker.internal` or LAN IP (Phase 5) |
| Nginx 502 | Not used in Phase 1 | Do not edit ERPNext vhosts |
| Optional provider “errors” in logs | Provider should be disabled | Keep `*_ENABLED=false`; core must not poll them |
| Message duplicated | Later phase | Idempotency keys on `jobs` |
| OCR / Ollama connection refused | Not installed or not enabled | Expected in Phase 1 |
| WAHA QR | Not part of this stack | Existing WAHA remains at `:3100` untouched |
| Migration failed | Schema change after apply | Restore backup; do not hand-edit production tables |

```bash
sudo ./scripts/diagnose.sh
```
