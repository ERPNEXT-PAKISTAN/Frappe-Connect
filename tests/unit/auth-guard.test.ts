import { describe, expect, it } from "vitest";
import { loadEnv, collectSecretLeaks } from "@frappe-connect/shared";
import { buildApp, closeApp } from "../../apps/api/src/app.ts";

const env = loadEnv({
  NODE_ENV: "test",
  DATABASE_URL: "postgres://frappe_connect:secret@frappe-connect-postgres:5432/frappe_connect",
  FRAPPE_CONNECT_ENCRYPTION_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  SESSION_SECRET: "session-secret-value",
});

describe("auth guard", () => {
  it("keeps health public", async () => {
    const { app, resources } = await buildApp(env, null);
    const response = await app.inject({ method: "GET", url: "/api/v1/health" });
    expect(response.statusCode).toBe(503);
    expect(response.json().app).toBe("ok");
    await closeApp(resources, app);
  });

  it("does not allow settings without a database", async () => {
    const { app, resources } = await buildApp(env, null);
    const response = await app.inject({ method: "GET", url: "/api/v1/settings/integrations" });
    expect(response.statusCode).toBe(503);
    expect(collectSecretLeaks(response.json())).toEqual([]);
    await closeApp(resources, app);
  });

  it("exposes setup status only as flags", async () => {
    const { app, resources } = await buildApp(env, null);
    const response = await app.inject({ method: "GET", url: "/api/v1/setup/status" });
    expect(response.statusCode).toBe(503);
    expect(JSON.stringify(response.json())).not.toContain("session-secret-value");
    await closeApp(resources, app);
  });

  it("does not include secrets in the public catalog", async () => {
    const { app, resources } = await buildApp(env, null);
    const response = await app.inject({ method: "GET", url: "/api/v1/settings/catalog" });
    expect(response.statusCode).toBe(200);
    expect(collectSecretLeaks(response.json())).toEqual([]);
    await closeApp(resources, app);
  });
});
