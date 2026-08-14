import { useEffect, useState } from "react";
import { fetchHealth, fetchStatus, type HealthResponse, type StatusResponse } from "../api";

function tone(value: string): string {
  if (value === "ok" || value === "connected") return "status-ok";
  if (value === "disabled") return "status-off";
  if (value === "error") return "status-err";
  return "";
}

export function DashboardPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchHealth(), fetchStatus()])
      .then(([h, s]) => {
        setHealth(h);
        setStatus(s);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Failed to load status");
      });
  }, []);

  return (
    <section>
      <h2 className="page-title">Dashboard</h2>
      <p className="page-sub">Core health only. Optional providers are not polled unless enabled, and live connectors are still later phases.</p>
      {error ? <div className="banner">{error}</div> : null}
      <div className="grid">
        <article className="card">
          <h3>Application</h3>
          <div className={`metric ${tone(health?.app ?? "")}`}>{health?.app ?? "…"}</div>
        </article>
        <article className="card">
          <h3>Database</h3>
          <div className={`metric ${tone(health?.database ?? "")}`}>{health?.database ?? "…"}</div>
        </article>
        <article className="card">
          <h3>Version</h3>
          <div className="metric">{status?.version ?? "…"}</div>
        </article>
        <article className="card">
          <h3>Deployment</h3>
          <div className="metric">{status?.deploymentMode ?? "…"}</div>
        </article>
      </div>
      <h3 style={{ margin: "24px 0 8px" }}>Optional providers</h3>
      <table className="table">
        <thead>
          <tr>
            <th>Provider</th>
            <th>State</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(health?.providers ?? {}).map(([name, state]) => (
            <tr key={name}>
              <td>{name}</td>
              <td className={tone(state)}>{state}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
