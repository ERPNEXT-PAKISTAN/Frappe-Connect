import { describe, expect, it } from "vitest";
import { healthForProviders } from "@frappe-connect/providers";
import { loadEnv } from "@frappe-connect/shared";
import { describeErpnextConnector, ERPNEXT_CONNECTOR_IMPLEMENTED } from "@frappe-connect/erpnext";

const base = {
  NODE_ENV: "test",
  DATABASE_URL: "postgres://frappe_connect:secret@frappe-connect-postgres:5432/frappe_connect",
  FRAPPE_CONNECT_ENCRYPTION_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  SESSION_SECRET: "session-secret-value",
};

describe("provider registry", () => {
  it("reports disabled without connecting", () => {
    const states = healthForProviders(loadEnv(base));
    expect(states.erpnext).toBe("disabled");
    expect(states.n8n).toBe("disabled");
    expect(states.waha).toBe("disabled");
    expect(states.telegram).toBe("disabled");
    expect(states.firebase).toBe("disabled");
    expect(states.ai).toBe("disabled");
    expect(states.ocr).toBe("disabled");
  });

  it("does not implement ERPNext in Phase 1", () => {
    expect(ERPNEXT_CONNECTOR_IMPLEMENTED).toBe(false);
    expect(describeErpnextConnector()).toMatch(/Phase 5/);
  });
});
