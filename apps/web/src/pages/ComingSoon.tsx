type Props = {
  title: string;
  phase: string;
};

export function ComingSoonPage({ title, phase }: Props) {
  return (
    <section>
      <h2 className="page-title">{title}</h2>
      <p className="page-sub">This screen is a placeholder so navigation is complete.</p>
      <div className="banner">Coming in a later phase ({phase}). No functionality is faked.</div>
      <article className="card">
        <h3>Phase 1 scope</h3>
        <p className="muted">
          The running application is the core foundation: dashboard, health API, PostgreSQL,
          settings flags, and deployment docs. Messaging, inbox, rules, and integrations are
          intentionally unimplemented.
        </p>
      </article>
    </section>
  );
}
