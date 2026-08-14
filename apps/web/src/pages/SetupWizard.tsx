import { useState, type FormEvent } from "react";
import { finishSetup } from "../api";
import { useAuth } from "../auth";

const OPTIONAL = [
  { id: "n8n", label: "n8n" },
  { id: "waha", label: "WAHA" },
  { id: "telegram", label: "Telegram" },
  { id: "firebase", label: "Firebase" },
  { id: "slack", label: "Slack" },
  { id: "discord", label: "Discord" },
  { id: "email", label: "Direct Email" },
  { id: "ai", label: "AI (OpenAI / Gemini / Claude / Ollama)" },
  { id: "ocr", label: "OCR" },
];

const MODES = [
  { id: "native", label: "Native Ubuntu" },
  { id: "docker", label: "Docker" },
  { id: "mixed", label: "Mixed" },
  { id: "remote", label: "Remote / custom" },
] as const;

export function SetupWizard() {
  const auth = useAuth();
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState<"docker" | "native" | "mixed" | "remote">("mixed");
  const [enabled, setEnabled] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function toggle(id: string) {
    setEnabled((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function createAdmin(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await auth.setupAdmin({ name, email, password });
      await finishSetup({ deploymentMode: mode, enabledProviders: enabled });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Setup failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="card auth-card" style={{ maxWidth: 560 }}>
        <h2 className="page-title">Welcome to Frappe-Connect</h2>
        <p className="page-sub">First-run setup. Optional services stay off unless you select them.</p>
        <p className="muted">Step {step} of 5</p>
        {error ? <div className="banner">{error}</div> : null}

        {step === 1 ? (
          <div>
            <p>This wizard creates an administrator. It does not modify ERPNext, n8n, WAHA, or Nginx.</p>
            <button className="btn btn-primary" type="button" onClick={() => setStep(2)}>
              Continue
            </button>
          </div>
        ) : null}

        {step === 2 ? (
          <div>
            <h3>Deployment</h3>
            {MODES.map((item) => (
              <label key={item.id} className="check">
                <input type="radio" name="mode" checked={mode === item.id} onChange={() => setMode(item.id)} />
                {item.label}
              </label>
            ))}
            <p className="muted">This host is a mixed setup: native ERPNext, Docker Frappe-Connect.</p>
            <button className="btn btn-primary" type="button" onClick={() => setStep(3)}>
              Continue
            </button>
          </div>
        ) : null}

        {step === 3 ? (
          <div>
            <h3>Database</h3>
            <p>PostgreSQL is already running as a dedicated Frappe-Connect container. ERPNext MariaDB is not used.</p>
            <button className="btn btn-primary" type="button" onClick={() => setStep(4)}>
              Continue
            </button>
          </div>
        ) : null}

        {step === 4 ? (
          <div>
            <h3>Optional integrations</h3>
            <p className="muted">Nothing is pre-selected. Detection is not enablement.</p>
            {OPTIONAL.map((item) => (
              <label key={item.id} className="check">
                <input type="checkbox" checked={enabled.includes(item.id)} onChange={() => toggle(item.id)} />
                {item.label}
              </label>
            ))}
            <div className="row-actions">
              <button className="btn" type="button" onClick={() => setStep(3)}>
                Back
              </button>
              <button className="btn btn-primary" type="button" onClick={() => setStep(5)}>
                Continue
              </button>
            </div>
          </div>
        ) : null}

        {step === 5 ? (
          <form onSubmit={(event) => void createAdmin(event)}>
            <h3>Administrator</h3>
            <label className="field">
              <span>Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
            <label className="field">
              <span>Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className="field">
              <span>Password (min 12 characters)</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={12} required />
            </label>
            <div className="row-actions">
              <button className="btn" type="button" onClick={() => setStep(4)}>
                Back
              </button>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? "Creating…" : "Create admin and finish"}
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
}
