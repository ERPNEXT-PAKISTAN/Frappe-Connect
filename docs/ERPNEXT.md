# ERPNext integration

**Phase 5.** Frappe-Connect stores ERPNext settings encrypted and calls the site **only** when:

1. Settings → ERPNext is **enabled**, and
2. an administrator clicks **Test Connection**.

Core health (`GET /api/v1/health`) never polls ERPNext. A failed ERPNext test does not take down the Frappe-Connect process. Disabled ERPNext is reported as `disabled` and is not contacted.

## Dedicated API user (required)

Do **not** use `Administrator`. Create a dedicated user such as `frappe-connect@company.com`.

In ERPNext / Frappe Desk:

1. **User** → New. Email `frappe-connect@company.com` (or your own dedicated address).
2. Assign roles needed for the work this gateway will do (at minimum enough to ping, read the logged-in user, and list Company if you want that in Test Connection).
3. Open the user → **API Access** → **Generate Keys**.
4. Copy **API Key** and **API Secret** once. Store them in Frappe-Connect Settings; they are encrypted at rest and never returned by the API.

Frappe-Connect does not create or modify ERPNext users.

## Settings

| Field | Purpose |
| ----- | ------- |
| Base URL | Site origin only. From Docker, `127.0.0.1` is the Frappe-Connect container. Use `http://host.docker.internal` or the LAN URL. |
| Site | Frappe site name. Sent as `X-Frappe-Site-Name` and `Host` so Nginx can select the right vhost. |
| Default company | Stored for later document posting; not required for Test Connection. |
| Request timeout | Milliseconds. Default `30000`. |
| Verify HTTPS certificate | Set to No only for a known broken lab certificate. |
| API Key / API Secret | Encrypted. Shown as `••••••••••••` after save. |

Do not hardcode bench paths or host-specific site names in the product. This host currently serves ERPNext at `http://ss.frappe.my` and `http://172.169.12.49` on port 80.

## What Test Connection does

Authenticated `GET` with `Authorization: token api_key:api_secret`:

- `/api/method/ping` (best-effort)
- `/api/method/frappe.auth.get_logged_user` (required)
- `/api/method/frappe.utils.change_log.get_versions` (optional)
- `/api/resource/Company?fields=["name"]` (optional)

The UI shows the API user, Frappe/ERPNext versions when permitted, and company names when permitted. Tokens never appear in logs or JSON responses.

## Docker note

The Frappe-Connect container uses `extra_hosts: host.docker.internal:host-gateway`. Native ERPNext Nginx stays on host port 80. Frappe-Connect does not join the n8n Compose network and does not use ERPNext MariaDB or Bench Redis.
