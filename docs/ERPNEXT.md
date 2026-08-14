# ERPNext integration

**Phase 5.** Phase 1 does not call ERPNext.

When implemented, use a dedicated API user (not Administrator), e.g. `frappe-connect@company.com`, with API key + secret. All URLs, site names, timeouts, and TLS verification are configurable. Do not hardcode `/home/frappe/frappe-bench` or `ss.frappe.my`.

On this host the production site is currently `ss.frappe.my` behind Nginx `:80`. From the Frappe-Connect container, `127.0.0.1` is wrong; use `host.docker.internal` or `http://172.169.12.49`.
