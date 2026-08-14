import { describe, expect, it } from "vitest";
import { testConnectionMessage, type IntegrationPublicView } from "../../apps/api/src/services/integrations.ts";

function view(overrides: Partial<IntegrationPublicView>): IntegrationPublicView {
  return {
    id: "waha",
    title: "WAHA",
    group: "WhatsApp",
    optional: true,
    implemented: false,
    phase: "Phase 7",
    description: "optional",
    enabled: false,
    status: "disabled",
    lastSuccessAt: null,
    lastError: null,
    config: {},
    secrets: { apiKey: { configured: true, display: "••••••••••••" } },
    configFields: [],
    secretFields: [{ key: "apiKey", label: "API Key" }],
    ...overrides,
  };
}

describe("test connection", () => {
  it("does not poll a disabled provider", () => {
    const result = testConnectionMessage(view({ enabled: false }));
    expect(result.polled).toBe(false);
    expect(result.status).toBe("disabled");
    expect(result.ok).toBe(true);
  });

  it("does not fake a live success for enabled unimplemented providers", () => {
    const result = testConnectionMessage(view({ enabled: true, status: "enabled" }));
    expect(result.polled).toBe(false);
    expect(result.status).toBe("not_implemented");
    expect(result.ok).toBe(false);
  });
});
