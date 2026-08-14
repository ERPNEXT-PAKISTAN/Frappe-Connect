import { useEffect, useState } from "react";
import { fetchStatus, type StatusResponse } from "../api";

export function SettingsPage() {
  const [status, setStatus] = useState<StatusResponse | null>(null);

  useEffect(() => {
    void fetchStatus().then(setStatus);
  }, []);

  return (
    <section>
      <h2 className="page-title">Settings</h2>
      <p className="page-sub">Read-only flags from environment. Test Connection belongs to later phases.</p>
      <div className="banner">
        Credentials are never returned by the API. Stored secrets will later display as ••••••••••••
        only.
      </div>
      <table className="table">
        <thead>
          <tr>
            <th>Integration</th>
            <th>Enabled</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(status?.providers ?? {}).map(([name, state]) => (
            <tr key={name}>
              <td>{name}</td>
              <td>{state === "disabled" ? "No" : "Yes"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
