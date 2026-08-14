# Sales Invoice → WhatsApp (this host)

Host-side automation. It is **not** inside the Frappe-Connect app yet. The app still does not send WhatsApp itself.

## Numbers

| Phone | Role |
| ----- | ---- |
| WAHA session `default` (the phone that scanned the QR) | **Sender** — company WhatsApp |
| Customer / Contact mobile | **Recipient** |

Do not log WAHA into the customer number.

## Flow

```text
Sales Invoice Submit
        │
        ▼
Server Script "Stamp invoice WhatsApp mobile"
  (Customer.mobile_no, then Contact)
        │
        ▼
Webhook "WhatsApp Invoice on Submit"
  POST http://127.0.0.1:5678/webhook/send-document
        │
        ▼
n8n "Send ERPNext document on WhatsApp"
        │
        ▼
WAHA  POST /api/sendText   session=default
```

Fires on **Submit** only (not Save / draft). Credit notes (`is_return`) are skipped. Historical invoices are not replayed.

PDF print formats on this site currently fail (`broken image links`), so the live path sends **text** (invoice name, customer, amount, status). Set `send_pdf: true` in the webhook JSON later if print is fixed.

## Files in this repo

| File | Purpose |
| ---- | ------- |
| [deploy/erpnext/stamp_invoice_whatsapp_mobile.py](../deploy/erpnext/stamp_invoice_whatsapp_mobile.py) | Server Script source |
| [deploy/erpnext/webhook_whatsapp_invoice_on_submit.json](../deploy/erpnext/webhook_whatsapp_invoice_on_submit.json) | Webhook definition |
| [deploy/n8n/send-erpnext-document-on-whatsapp.json](../deploy/n8n/send-erpnext-document-on-whatsapp.json) | n8n workflow (WAHA key is `__WAHA_API_KEY__`) |

Replace `__WAHA_API_KEY__` from `/home/frappe/n8n/.env` (`WAHA_API_KEY`) when importing. Do not commit the real key.

## Live records on `ss.frappe.my`

These already exist on the site (not created by `docker compose` for Frappe-Connect):

- Server Script **Stamp invoice WhatsApp mobile** (Before Submit, Sales Invoice)
- Webhook **WhatsApp Invoice on Submit**
- n8n workflow **Send ERPNext document on WhatsApp** (`FcSendDocument01`), path `/webhook/send-document`

Put a WhatsApp number on **Customer.mobile_no** or a linked **Contact**. Invoice `contact_mobile` is filled automatically on submit.

## Check after a submit

- ERPNext **Webhook Request Log**
- n8n **Executions**
- WAHA session `default` must stay **WORKING**

## Next (planned)

- Fix Sales Invoice print formats so a PDF can be attached
- Optional: move this send path into Frappe-Connect instead of n8n
