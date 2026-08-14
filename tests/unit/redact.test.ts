import { describe, expect, it } from "vitest";
import { assertNoSecretsInPayload, collectSecretLeaks, maskSecret } from "@frappe-connect/shared";

describe("secret redaction", () => {
  it("masks stored secrets for UI", () => {
    expect(maskSecret("super-secret")).toBe("••••••••••••");
  });

  it("detects secret fields in API payloads", () => {
    const leaks = collectSecretLeaks({
      database: "ok",
      apiKey: "live-key",
      providers: { waha: "disabled" },
    });
    expect(leaks).toContain("$.apiKey");
  });

  it("allows health payloads without secrets", () => {
    expect(() =>
      assertNoSecretsInPayload({
        status: "ok",
        app: "ok",
        database: "ok",
        providers: { waha: "disabled", n8n: "disabled" },
      }),
    ).not.toThrow();
  });
});
