export type HealthResponse = {
  status: string;
  app: string;
  database: string;
  version: string;
  providers: Record<string, string>;
};

export type StatusResponse = {
  app: string;
  name: string;
  version: string;
  schemaVersion: number;
  deploymentMode: string;
  database: string;
  providers: Record<string, string>;
  notes: Record<string, string>;
};

export type User = {
  id: string;
  email: string;
  name: string;
  role: string;
};

export type SecretView = { configured: boolean; display: string };

export type IntegrationView = {
  id: string;
  title: string;
  group: string;
  optional: boolean;
  implemented: boolean;
  phase: string;
  description: string;
  installHint?: string;
  enabled: boolean;
  status: string;
  lastSuccessAt: string | null;
  lastError: string | null;
  config: Record<string, unknown>;
  secrets: Record<string, SecretView>;
  configFields: Array<{
    key: string;
    label: string;
    kind: string;
    help?: string;
    placeholder?: string;
    options?: { value: string; label: string }[];
  }>;
  secretFields: Array<{ key: string; label: string }>;
};

async function parse(response: Response): Promise<unknown> {
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) {
    const error = typeof data === "object" && data && "error" in data ? String(data.error) : response.statusText;
    throw new Error(error);
  }
  return data;
}

function request(url: string, init?: RequestInit): Promise<unknown> {
  return fetch(url, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  }).then(parse);
}

export function fetchHealth(): Promise<HealthResponse> {
  return request("/api/v1/health") as Promise<HealthResponse>;
}

export function fetchStatus(): Promise<StatusResponse> {
  return request("/api/v1/status") as Promise<StatusResponse>;
}

export function fetchSetupStatus(): Promise<{ needsSetup: boolean; hasAdmin: boolean }> {
  return request("/api/v1/setup/status") as Promise<{ needsSetup: boolean; hasAdmin: boolean }>;
}

export function createAdmin(body: { name: string; email: string; password: string }): Promise<{ user: User }> {
  return request("/api/v1/setup/admin", { method: "POST", body: JSON.stringify(body) }) as Promise<{ user: User }>;
}

export function finishSetup(body: {
  deploymentMode: string;
  enabledProviders: string[];
}): Promise<{ ok: boolean }> {
  return request("/api/v1/setup/finish", { method: "POST", body: JSON.stringify(body) }) as Promise<{ ok: boolean }>;
}

export function login(body: { email: string; password: string }): Promise<{ user: User }> {
  return request("/api/v1/auth/login", { method: "POST", body: JSON.stringify(body) }) as Promise<{ user: User }>;
}

export function logout(): Promise<{ ok: boolean }> {
  return request("/api/v1/auth/logout", { method: "POST" }) as Promise<{ ok: boolean }>;
}

export function fetchMe(): Promise<{ user: User }> {
  return request("/api/v1/auth/me") as Promise<{ user: User }>;
}

export function fetchIntegrations(): Promise<{ integrations: IntegrationView[] }> {
  return request("/api/v1/settings/integrations") as Promise<{ integrations: IntegrationView[] }>;
}

export function saveIntegration(
  provider: string,
  body: { enabled?: boolean; config?: Record<string, unknown>; secrets?: Record<string, string | null> },
): Promise<{ integration: IntegrationView }> {
  return request(`/api/v1/settings/integrations/${provider}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  }) as Promise<{ integration: IntegrationView }>;
}

export function testIntegration(provider: string): Promise<{
  ok: boolean;
  status: string;
  polled: boolean;
  message?: string;
  user?: string;
  frappeVersion?: string;
  erpnextVersion?: string;
  companies?: string[];
}> {
  return request(`/api/v1/settings/integrations/${provider}/test`, { method: "POST" }) as Promise<{
    ok: boolean;
    status: string;
    polled: boolean;
    message?: string;
    user?: string;
    frappeVersion?: string;
    erpnextVersion?: string;
    companies?: string[];
  }>;
}

export function fetchGeneral(): Promise<{ deploymentMode: string; appUrl: string; nodeEnv: string }> {
  return request("/api/v1/settings/general") as Promise<{
    deploymentMode: string;
    appUrl: string;
    nodeEnv: string;
  }>;
}

export function saveGeneral(body: { deploymentMode: string }): Promise<{ ok: boolean }> {
  return request("/api/v1/settings/general", { method: "PATCH", body: JSON.stringify(body) }) as Promise<{ ok: boolean }>;
}
