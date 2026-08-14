import { describe, expect, it } from "vitest";
import {
  buildErpnextInput,
  describeErpnextConnector,
  ERPNEXT_CONNECTOR_IMPLEMENTED,
  probeErpnext,
  type FetchLike,
} from "@frappe-connect/erpnext";
import { collectSecretLeaks } from "@frappe-connect/shared";

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

describe("ERPNext connector", () => {
  it("is implemented for Test Connection only", () => {
    expect(ERPNEXT_CONNECTOR_IMPLEMENTED).toBe(true);
    expect(describeErpnextConnector()).toMatch(/Phase 5/);
    expect(describeErpnextConnector()).toMatch(/dedicated API user/);
  });

  it("refuses to call out without URL or credentials", () => {
    expect(() => buildErpnextInput({}, {})).toThrow(/Base URL/);
    expect(() =>
      buildErpnextInput({ baseUrl: "http://erp.example.com" }, { apiKey: "k" }),
    ).toThrow(/API Key and API Secret/);
  });

  it("probes ping, logged user, versions, and companies without leaking secrets", async () => {
    const calls: Array<{ url: string; headers: Record<string, string> }> = [];
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push({ url, headers: init.headers ?? {} });
      if (url.endsWith("/api/method/ping")) {
        return jsonResponse({ message: "pong" });
      }
      if (url.includes("get_logged_user")) {
        return jsonResponse({ message: "frappe-connect@company.com" });
      }
      if (url.includes("get_versions")) {
        return jsonResponse({
          message: {
            frappe: { version: "16.29.0" },
            erpnext: { version: "16.30.0" },
          },
        });
      }
      if (url.includes("/api/resource/Company")) {
        return jsonResponse({ data: [{ name: "Demo Company" }] });
      }
      return jsonResponse({ exc: "unexpected" }, 404);
    };

    const result = await probeErpnext(
      buildErpnextInput(
        { baseUrl: "http://host.docker.internal", site: "erp.example.com" },
        { apiKey: "live-key", apiSecret: "live-secret" },
      ),
      fetchImpl,
    );

    expect(result.ok).toBe(true);
    expect(result.user).toBe("frappe-connect@company.com");
    expect(result.frappeVersion).toBe("16.29.0");
    expect(result.erpnextVersion).toBe("16.30.0");
    expect(result.companies).toEqual(["Demo Company"]);
    expect(collectSecretLeaks(result)).toEqual([]);
    expect(JSON.stringify(result)).not.toContain("live-key");
    expect(JSON.stringify(result)).not.toContain("live-secret");
    expect(calls[0]?.headers.Authorization).toBe("token live-key:live-secret");
    expect(calls[0]?.headers["X-Frappe-Site-Name"]).toBe("erp.example.com");
    expect(calls[0]?.headers.Host).toBe("erp.example.com");
    expect(calls.some((call) => call.url.includes("get_logged_user"))).toBe(true);
  });

  it("redacts tokens from ERPNext error bodies", async () => {
    const fetchImpl: FetchLike = async () =>
      jsonResponse({ exc: "bad token abcdef.secret-value" }, 401);

    await expect(
      probeErpnext(
        {
          baseUrl: "http://erp.example.com",
          auth: { apiKey: "k", apiSecret: "s" },
        },
        fetchImpl,
      ),
    ).rejects.toThrow(/token \[redacted\]/);
  });

  it("still succeeds when versions or companies are forbidden", async () => {
    const fetchImpl: FetchLike = async (url) => {
      if (url.includes("get_logged_user")) {
        return jsonResponse({ message: "frappe-connect@company.com" });
      }
      if (url.endsWith("/api/method/ping")) {
        return jsonResponse({ message: "pong" });
      }
      return jsonResponse({ exc: "forbidden" }, 403);
    };

    const result = await probeErpnext(
      {
        baseUrl: "http://erp.example.com",
        auth: { apiKey: "k", apiSecret: "s" },
      },
      fetchImpl,
    );
    expect(result.ok).toBe(true);
    expect(result.user).toBe("frappe-connect@company.com");
    expect(result.companies).toEqual([]);
    expect(result.frappeVersion).toBeUndefined();
  });
});
