export type ErpnextAuth = {
  apiKey: string;
  apiSecret: string;
};

export type ErpnextConnectionInput = {
  baseUrl: string;
  site?: string;
  timeoutMs?: number;
  verifySsl?: boolean;
  auth: ErpnextAuth;
};

export type ErpnextProbeResult = {
  ok: true;
  user: string;
  frappeVersion?: string;
  erpnextVersion?: string;
  companies: string[];
};

export type FetchLike = (
  url: string,
  init: {
    method?: string;
    headers?: Record<string, string>;
    signal?: AbortSignal;
    dispatcher?: unknown;
  },
) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
  text: () => Promise<string>;
}>;

function trimSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

function headerRecord(site?: string, auth?: ErpnextAuth): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (auth) {
    headers.Authorization = `token ${auth.apiKey}:${auth.apiSecret}`;
  }
  if (site && site.trim()) {
    headers["X-Frappe-Site-Name"] = site.trim();
    headers.Host = site.trim();
  }
  return headers;
}

function asObject(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function redact(message: string): string {
  return message
    .replace(/token\s+\S+/gi, "token [redacted]")
    .replace(/api[_-]?secret[=:]\s*\S+/gi, "api_secret=[redacted]");
}

async function erpnextGet(
  input: ErpnextConnectionInput,
  path: string,
  fetchImpl: FetchLike,
): Promise<unknown> {
  const timeoutMs = input.timeoutMs && input.timeoutMs > 0 ? input.timeoutMs : 30_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const url = `${trimSlash(input.baseUrl)}${path}`;
  try {
    const init: {
      method: string;
      headers: Record<string, string>;
      signal: AbortSignal;
      dispatcher?: unknown;
    } = {
      method: "GET",
      headers: headerRecord(input.site, input.auth),
      signal: controller.signal,
    };
    if (input.verifySsl === false && url.startsWith("https:")) {
      const { Agent } = await import("node:undici");
      init.dispatcher = new Agent({ connect: { rejectUnauthorized: false } });
    }
    const response = await fetchImpl(url, init);
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`ERPNext responded ${response.status}: ${redact(body.slice(0, 180))}`);
    }
    return response.json();
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`ERPNext request timed out after ${timeoutMs}ms`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function versionOf(payload: unknown, app: string): string | undefined {
  const root = asObject(payload);
  const message = asObject(root.message);
  const entry = asObject(message[app]);
  const version = entry.version;
  return typeof version === "string" ? version : undefined;
}

function companiesFrom(payload: unknown): string[] {
  const root = asObject(payload);
  const data = root.data;
  if (!Array.isArray(data)) {
    return [];
  }
  return data
    .map((row) => {
      const item = asObject(row);
      return typeof item.name === "string" ? item.name : "";
    })
    .filter(Boolean);
}

export function validateErpnextInput(input: Partial<ErpnextConnectionInput>): asserts input is ErpnextConnectionInput {
  if (!input.baseUrl || !input.baseUrl.trim()) {
    throw new Error("ERPNext Base URL is required");
  }
  if (!input.auth?.apiKey || !input.auth.apiSecret) {
    throw new Error("ERPNext API Key and API Secret are required");
  }
}

export function buildErpnextInput(
  config: Record<string, unknown>,
  secrets: Record<string, string>,
): ErpnextConnectionInput {
  const timeoutRaw = config.timeoutMs;
  const timeoutMs =
    typeof timeoutRaw === "number"
      ? timeoutRaw
      : typeof timeoutRaw === "string" && timeoutRaw.trim()
        ? Number(timeoutRaw)
        : 30_000;
  const input: ErpnextConnectionInput = {
    baseUrl: typeof config.baseUrl === "string" ? config.baseUrl.trim() : "",
    site: typeof config.site === "string" && config.site.trim() ? config.site.trim() : undefined,
    timeoutMs: Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 30_000,
    verifySsl: config.verifySsl !== false && config.verifySsl !== "false",
    auth: {
      apiKey: secrets.apiKey ?? "",
      apiSecret: secrets.apiSecret ?? "",
    },
  };
  validateErpnextInput(input);
  return input;
}

/**
 * Live ERPNext probe. Call only when the integration is enabled and the
 * administrator clicks Test Connection. Do not use from core health.
 */
export async function probeErpnext(
  input: ErpnextConnectionInput,
  fetchImpl: FetchLike = fetch as FetchLike,
): Promise<ErpnextProbeResult> {
  validateErpnextInput(input);
  try {
    await erpnextGet(input, "/api/method/ping", fetchImpl);
  } catch {
    // Authenticated methods are the real probe; ping is best-effort.
  }
  const who = asObject(await erpnextGet(input, "/api/method/frappe.auth.get_logged_user", fetchImpl));
  const user = typeof who.message === "string" ? who.message : "";
  if (!user) {
    throw new Error("ERPNext authentication succeeded but no user was returned");
  }

  let frappeVersion: string | undefined;
  let erpnextVersion: string | undefined;
  try {
    const versions = await erpnextGet(input, "/api/method/frappe.utils.change_log.get_versions", fetchImpl);
    frappeVersion = versionOf(versions, "frappe");
    erpnextVersion = versionOf(versions, "erpnext");
  } catch {
    frappeVersion = undefined;
    erpnextVersion = undefined;
  }

  let companies: string[] = [];
  try {
    const list = await erpnextGet(
      input,
      "/api/resource/Company?fields=[\"name\"]&limit_page_length=50",
      fetchImpl,
    );
    companies = companiesFrom(list);
  } catch {
    companies = [];
  }

  return {
    ok: true,
    user,
    frappeVersion,
    erpnextVersion,
    companies,
  };
}

export const ERPNEXT_CONNECTOR_IMPLEMENTED = true;

export function describeErpnextConnector(): string {
  return "Phase 5 ERPNext connector. Called only when enabled and Test Connection is used. Create a dedicated API user; do not use Administrator.";
}
