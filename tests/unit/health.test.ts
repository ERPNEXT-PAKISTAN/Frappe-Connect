import { describe, expect, it } from "vitest";
import { loadEnv } from "@frappe-connect/shared";
import { collectSecretLeaks } from "@frappe-connect/shared";
import { buildApp, closeApp } from "../../apps/api/src/app.ts";

const env = loadEnv({
  NODE_ENV: "test",
  APP_PORT: "8080",
  DATABASE_URL: "postgres://frappe_connect:secret@frappe-connect-postgres:5432/frappe_connect",
  FRAPPE_CONNECT_ENCRYPTION_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  SESSION_SECRET: "session-secret-value",
  ERPNEXT_ENABLED: "false",
  N8N_ENABLED: "false",
  WAHA_ENABLED: "false",
  AI_ENABLED: "false",
  OCR_ENABLED: "false",
});

describe("health API", () => {
  it("starts and serves /api/v1/health without optional providers", async () => {
    const { app, resources } = await buildApp(env, null);
    const response = await app.inject({ method: "GET", url: "/api/v1/health" });
    const body = response.json();
    expect(body.app).toBe("ok");
    expect(body.version).toBe("0.3.0");
    expect(body.providers.erpnext).toBe("disabled");
    expect(body.providers.n8n).toBe("disabled");
    expect(body.providers.waha).toBe("disabled");
    expect(body.providers.ai).toBe("disabled");
    expect(body.providers.ocr).toBe("disabled");
    expect(collectSecretLeaks(body)).toEqual([]);
    expect(JSON.stringify(body)).not.toMatch(/postgres:\/\//);
    expect(JSON.stringify(body)).not.toContain(env.FRAPPE_CONNECT_ENCRYPTION_KEY);
    await closeApp(resources, app);
  });

  it("does not expose secrets on /api/v1/status", async () => {
    const { app, resources } = await buildApp(env, null);
    const response = await app.inject({ method: "GET", url: "/api/v1/status" });
    const body = response.json();
    expect(body.deploymentMode).toBe("docker");
    expect(collectSecretLeaks(body)).toEqual([]);
    expect(JSON.stringify(body).toLowerCase()).not.toContain("session-secret-value");
    await closeApp(resources, app);
  });
});
