# n8n

**Optional. Phase 10.** Frappe-Connect does not require n8n.

On this host n8n already runs at port 5678 via `/home/frappe/n8n/docker-compose.yml`. Do not modify that file. If enabled later, configure `N8N_URL` (for example `http://host.docker.internal:5678`). Detection ≠ enablement.

A host workflow **Send ERPNext document on WhatsApp** (`POST /webhook/send-document`) is used by the ERPNext Sales Invoice webhook. See [INVOICE_WHATSAPP.md](INVOICE_WHATSAPP.md) and [deploy/n8n/send-erpnext-document-on-whatsapp.json](../deploy/n8n/send-erpnext-document-on-whatsapp.json).
