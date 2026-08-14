# Development

```bash
cd /home/frappe/frappe-connect
npm install
cp .env.example .env
npm run lint
npm run typecheck
npm test
npm run build
```

API dev server: `npm run dev:api` (expects `DATABASE_URL`).  
Web: `npm run dev:web` (proxies `/api` to `127.0.0.1:8080`).

Do not point Frappe-Connect at ERPNext MariaDB or Bench Redis. Do not start Puppeteer, Ollama clients, or Tesseract in Phase 1.
