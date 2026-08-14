import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  fetchGeneral,
  fetchIntegrations,
  saveGeneral,
  saveIntegration,
  testIntegration,
  type IntegrationView,
} from "../api";

const SYSTEM_SECTIONS = [
  { id: "general", label: "General" },
  { id: "deployment", label: "Deployment" },
  { id: "database", label: "Database" },
  { id: "queue", label: "Queue" },
  { id: "storage", label: "Storage" },
  { id: "security", label: "Security" },
  { id: "logging", label: "Logging" },
  { id: "backup", label: "Backup" },
  { id: "advanced", label: "Advanced" },
];

export function SettingsPage() {
  const [section, setSection] = useState("general");
  const [integrations, setIntegrations] = useState<IntegrationView[]>([]);
  const [deploymentMode, setDeploymentMode] = useState("docker");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    const [list, general] = await Promise.all([fetchIntegrations(), fetchGeneral()]);
    setIntegrations(list.integrations);
    setDeploymentMode(general.deploymentMode);
  }

  useEffect(() => {
    void reload().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Failed to load settings");
    });
  }, []);

  const current = integrations.find((item) => item.id === section);
  const nav = useMemo(() => {
    const integrationNav = integrations.map((item) => ({ id: item.id, label: item.title }));
    return [...SYSTEM_SECTIONS.slice(0, 2), ...integrationNav, ...SYSTEM_SECTIONS.slice(2)];
  }, [integrations]);

  return (
    <section>
      <h2 className="page-title">Settings</h2>
      <p className="page-sub">
        Credentials are stored encrypted and never returned. ERPNext is contacted only when it is
        enabled and you click Test Connection. Other optional providers are not polled.
      </p>
      {error ? <div className="banner">{error}</div> : null}
      {message ? <div className="banner banner-ok">{message}</div> : null}
      <div className="settings-layout">
        <nav className="settings-nav">
          {nav.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === section ? "active" : undefined}
              onClick={() => {
                setMessage(null);
                setSection(item.id);
              }}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div>
          {current ? (
            <IntegrationPanel
              view={current}
              onSaved={async (next, note) => {
                setIntegrations((list) => list.map((item) => (item.id === next.id ? next : item)));
                setMessage(note);
              }}
            />
          ) : (
            <SystemPanel
              section={section}
              deploymentMode={deploymentMode}
              onSaveMode={async (mode) => {
                await saveGeneral({ deploymentMode: mode });
                setDeploymentMode(mode);
                setMessage("Deployment mode saved.");
              }}
            />
          )}
        </div>
      </div>
    </section>
  );
}

function SystemPanel({
  section,
  deploymentMode,
  onSaveMode,
}: {
  section: string;
  deploymentMode: string;
  onSaveMode: (mode: string) => Promise<void>;
}) {
  if (section === "deployment" || section === "general") {
    return (
      <article className="card">
        <h3>{section === "general" ? "General" : "Deployment"}</h3>
        <p className="muted">Choose how this Frappe-Connect instance is described. It does not move containers.</p>
        <label className="field">
          <span>Deployment mode</span>
          <select value={deploymentMode} onChange={(e) => void onSaveMode(e.target.value)}>
            <option value="docker">Docker</option>
            <option value="native">Native Ubuntu</option>
            <option value="mixed">Mixed</option>
            <option value="remote">Remote / custom</option>
          </select>
        </label>
      </article>
    );
  }
  const copy: Record<string, string> = {
    database: "Dedicated PostgreSQL for Frappe-Connect. ERPNext MariaDB is not used.",
    queue: "Database-backed queue. Redis is optional and not installed.",
    storage: "Local metadata in PostgreSQL. Object storage is optional later.",
    security: "AES-256-GCM provider secrets. Master key is not stored in the database.",
    logging: "Application logs redact tokens and passwords.",
    backup: "Use sudo ./scripts/backup.sh. Restore requires confirmation.",
    advanced: "Feature flags in Settings → each integration. Disabled providers are not polled.",
  };
  return (
    <article className="card">
      <h3>{section}</h3>
      <p className="muted">{copy[section]}</p>
    </article>
  );
}

function IntegrationPanel({
  view,
  onSaved,
}: {
  view: IntegrationView;
  onSaved: (view: IntegrationView, note: string) => Promise<void>;
}) {
  const [enabled, setEnabled] = useState(view.enabled);
  const [config, setConfig] = useState<Record<string, string>>({});
  const [secrets, setSecrets] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [testNote, setTestNote] = useState<string | null>(null);

  useEffect(() => {
    setEnabled(view.enabled);
    const next: Record<string, string> = {};
    for (const field of view.configFields) {
      const value = view.config[field.key];
      next[field.key] = value === undefined || value === null ? "" : String(value);
    }
    setConfig(next);
    setSecrets({});
    setTestNote(null);
  }, [view]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const secretPayload: Record<string, string> = {};
      for (const [key, value] of Object.entries(secrets)) {
        if (value.trim() !== "") {
          secretPayload[key] = value;
        }
      }
      const parsedConfig: Record<string, unknown> = {};
      for (const field of view.configFields) {
        const raw = config[field.key] ?? "";
        if (field.kind === "boolean") {
          parsedConfig[field.key] = raw === "true";
        } else if (field.kind === "number" && raw !== "") {
          parsedConfig[field.key] = Number(raw);
        } else {
          parsedConfig[field.key] = raw;
        }
      }
      const result = await saveIntegration(view.id, {
        enabled,
        config: parsedConfig,
        secrets: Object.keys(secretPayload).length > 0 ? secretPayload : undefined,
      });
      await onSaved(result.integration, `${view.title} saved. Secrets are not shown again.`);
    } finally {
      setBusy(false);
    }
  }

  async function onTest() {
    const result = await testIntegration(view.id);
    const parts = [result.message ?? result.status];
    if (result.ok && result.frappeVersion) {
      parts.push(`Frappe ${result.frappeVersion}`);
    }
    if (result.ok && result.erpnextVersion) {
      parts.push(`ERPNext ${result.erpnextVersion}`);
    }
    if (result.ok && result.companies && result.companies.length > 0) {
      parts.push(`Companies: ${result.companies.join(", ")}`);
    }
    setTestNote(parts.join(" · "));
  }

  return (
    <form className="card" onSubmit={(event) => void onSubmit(event)}>
      <h3>{view.title}</h3>
      <p className="muted">{view.description}</p>
      {view.installHint ? <p className="muted">{view.installHint}</p> : null}
      <p>
        Status: <strong>{view.status}</strong>
        {view.optional ? " · Optional" : ""} · {view.phase}
      </p>
      {view.lastError ? <p className="status-err">Last error: {view.lastError}</p> : null}
      {view.lastSuccessAt ? <p className="muted">Last success: {view.lastSuccessAt}</p> : null}
      <label className="check">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        Enabled
      </label>
      {view.configFields.map((field) => (
        <label key={field.key} className="field">
          <span>{field.label}</span>
          {field.kind === "boolean" ? (
            <select
              value={config[field.key] || "false"}
              onChange={(e) => setConfig((current) => ({ ...current, [field.key]: e.target.value }))}
            >
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          ) : field.kind === "select" ? (
            <select
              value={config[field.key] ?? ""}
              onChange={(e) => setConfig((current) => ({ ...current, [field.key]: e.target.value }))}
            >
              {(field.options ?? []).map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              type={field.kind === "number" ? "number" : "text"}
              placeholder={field.placeholder}
              value={config[field.key] ?? ""}
              onChange={(e) => setConfig((current) => ({ ...current, [field.key]: e.target.value }))}
            />
          )}
        </label>
      ))}
      {view.secretFields.map((field) => {
        const stored = view.secrets[field.key];
        return (
          <label key={field.key} className="field">
            <span>
              {field.label}
              {stored?.configured ? " · currently ••••••••••••" : ""}
            </span>
            <input
              type="password"
              autoComplete="new-password"
              placeholder={stored?.configured ? "Replace secret" : ""}
              value={secrets[field.key] ?? ""}
              onChange={(e) => setSecrets((current) => ({ ...current, [field.key]: e.target.value }))}
            />
          </label>
        );
      })}
      {testNote ? <p className="muted">{testNote}</p> : null}
      <div className="row-actions">
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </button>
        <button className="btn" type="button" onClick={() => void onTest()}>
          Test connection
        </button>
      </div>
    </form>
  );
}
