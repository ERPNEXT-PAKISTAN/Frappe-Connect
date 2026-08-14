import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import { AppShell } from "./layout/AppShell";
import { DashboardPage } from "./pages/Dashboard";
import { ComingSoonPage } from "./pages/ComingSoon";
import { SettingsPage } from "./pages/Settings";
import { LoginPage } from "./pages/Login";
import { SetupWizard } from "./pages/SetupWizard";

export function App() {
  const auth = useAuth();
  if (auth.loading) {
    return <div className="auth-wrap muted">Loading Frappe-Connect…</div>;
  }
  if (auth.error && auth.needsSetup === false && !auth.user) {
    return <div className="auth-wrap">{auth.error}</div>;
  }
  if (auth.needsSetup) {
    return <SetupWizard />;
  }
  if (!auth.user) {
    return <LoginPage />;
  }
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route path="inbox" element={<ComingSoonPage title="Inbox" phase="Phase 8" />} />
        <Route path="messages" element={<ComingSoonPage title="Messages" phase="Phase 8" />} />
        <Route path="queue" element={<ComingSoonPage title="Queue" phase="Phase 9" />} />
        <Route path="templates" element={<ComingSoonPage title="Templates" phase="Phase 9" />} />
        <Route path="rules" element={<ComingSoonPage title="Rules" phase="Phase 9" />} />
        <Route path="channels" element={<ComingSoonPage title="Channels" phase="Phase 6+" />} />
        <Route path="webhooks" element={<ComingSoonPage title="Webhooks" phase="Phase 6" />} />
        <Route path="contacts" element={<ComingSoonPage title="Contacts" phase="Phase 8" />} />
        <Route path="automations" element={<ComingSoonPage title="Automations" phase="Phase 10" />} />
        <Route path="logs" element={<ComingSoonPage title="Logs" phase="later" />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
