import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth";

const links = [
  { to: "/", label: "Dashboard" },
  { to: "/inbox", label: "Inbox" },
  { to: "/messages", label: "Messages" },
  { to: "/queue", label: "Queue" },
  { to: "/templates", label: "Templates" },
  { to: "/rules", label: "Rules" },
  { to: "/channels", label: "Channels" },
  { to: "/webhooks", label: "Webhooks" },
  { to: "/contacts", label: "Contacts" },
  { to: "/automations", label: "Automations" },
  { to: "/logs", label: "Logs" },
  { to: "/settings", label: "Settings" },
];

export function AppShell() {
  const auth = useAuth();
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">FC</div>
          <div>
            <h1>Frappe-Connect</h1>
            <p>Messaging gateway</p>
          </div>
        </div>
        <nav>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) => (isActive ? "active" : undefined)}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="muted">{auth.user?.email}</div>
          <button className="btn" type="button" onClick={() => void auth.logout()}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
