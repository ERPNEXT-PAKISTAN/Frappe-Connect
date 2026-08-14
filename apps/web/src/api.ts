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

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch("/api/v1/health");
  return response.json() as Promise<HealthResponse>;
}

export async function fetchStatus(): Promise<StatusResponse> {
  const response = await fetch("/api/v1/status");
  return response.json() as Promise<StatusResponse>;
}
