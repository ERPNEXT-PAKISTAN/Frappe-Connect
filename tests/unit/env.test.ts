import { describe, expect, it } from "vitest";
import { formatEnvErrors, loadEnv, providerFlags } from "@frappe-connect/shared";

const valid = {
  NODE_ENV: "test",
  DATABASE_URL: "postgres://frappe_connect:secret@frappe-connect-postgres:5432/frappe_connect",
  FRAPPE_CONNECT_ENCRYPTION_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  SESSION_SECRET: "session-secret-value",
};

describe("core configuration", () => {
  it("loads a valid core env", () => {
    const env = loadEnv(valid);
    expect(env.APP_PORT).toBe(8080);
    expect(env.ERPNEXT_ENABLED).toBe(false);
    expect(env.N8N_ENABLED).toBe(false);
    expect(env.WAHA_ENABLED).toBe(false);
    expect(env.AI_ENABLED).toBe(false);
    expect(env.OCR_ENABLED).toBe(false);
  });

  it("fails clearly when DATABASE_URL is missing", () => {
    expect(() => loadEnv({ ...valid, DATABASE_URL: "" })).toThrow(/DATABASE_URL/);
    expect(() => loadEnv({ ...valid, DATABASE_URL: "" })).toThrow(/cannot start/);
  });

  it("fails clearly when the encryption key is too short", () => {
    expect(() => loadEnv({ ...valid, FRAPPE_CONNECT_ENCRYPTION_KEY: "short" })).toThrow(
      /FRAPPE_CONNECT_ENCRYPTION_KEY/,
    );
  });

  it("does not require optional provider credentials when disabled", () => {
    const env = loadEnv({
      ...valid,
      N8N_ENABLED: "false",
      WAHA_ENABLED: "false",
      ERPNEXT_ENABLED: "false",
    });
    expect(env.N8N_URL).toBeUndefined();
    expect(env.WAHA_URL).toBeUndefined();
  });

  it("requires URL only when a provider is enabled", () => {
    expect(() => loadEnv({ ...valid, N8N_ENABLED: "true" })).toThrow(/N8N_URL/);
  });

  it("keeps optional flags disabled by default", () => {
    const flags = providerFlags(loadEnv(valid));
    expect(Object.values(flags).every((value) => value === false)).toBe(true);
  });
});

describe("formatEnvErrors", () => {
  it("exists for operator-facing messages", () => {
    expect(typeof formatEnvErrors).toBe("function");
  });
});
