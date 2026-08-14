# WhatsApp

**Later phases.** Provider abstraction:

```text
WhatsApp
├── WAHA              (optional, unofficial)
├── whatsapp-web.js   (optional, unofficial)
└── Meta Cloud API    (optional, official)
```

Only one provider may control a given number/session.

This host already has WAHA on `:3100` (WEBJS). Frappe-Connect does not query it in Phase 1. `WAHA_ENABLED` defaults to false.

WAHA and whatsapp-web.js are unofficial and may break or conflict with WhatsApp terms. Prefer Meta Cloud API for official production messaging.
