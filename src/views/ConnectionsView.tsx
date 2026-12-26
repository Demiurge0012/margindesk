import { Icon, SectionHeader, Status, ViewHeader } from '../ui';
export function ConnectionsView({ resetDemo }: { resetDemo: () => void }) {
  const connections = [
    { name: 'QuickBooks Online', purpose: 'Read/write draft invoices, open receivables, payment status', scope: 'Least-privilege accounting scopes · customer OAuth' },
    { name: 'Google Workspace / Gmail', purpose: 'Monitor authorized supplier and customer threads; prepare drafts', scope: 'Restricted scopes require Google verification for public use' },
    { name: 'Dispatch / FSM', purpose: 'Job completion, appointments, technician skills, completion notes', scope: 'Adapter required for ServiceTitan, Housecall Pro, or another system' },
    { name: 'Supplier accounts', purpose: 'PO status and backorders from authorized email or supplier APIs', scope: 'No automated ordering or vendor credential sharing' },
  ];
  return <><ViewHeader eyebrow="INTEGRATIONS & RELEASE BOUNDARY" title="What is connected—and what is not." description="The free demo deliberately keeps synthetic records separate from a real shop. Production connections require explicit shop authorization."/>
    <div className="offline-banner"><Icon name="settings" size={23}/><div><h3>Static demo · all services disconnected</h3><p>No OAuth, email, accounting, GPS, dispatch, or paid AI connection exists in this deployment. Buttons modify only synthetic records stored in this browser.</p></div></div>
    <section className="panel"><SectionHeader title="Production connection requirements" detail="These are implementation requirements, not active integrations."/><div className="connector-list">{connections.map((item) => <article className="connector" key={item.name}><div><h3>{item.name}</h3><Status tone="neutral">Not connected</Status></div><p>{item.purpose}</p><small>{item.scope}</small></article>)}</div></section>
    <section className="panel"><SectionHeader title="Operations and safety"/><ul className="release-checklist"><li><Icon name="check"/>Deterministic invoice balances, costs, aging, and margin calculations</li><li><Icon name="check"/>Review screen before closeout, reminders, estimates, or agreement proposals</li><li><Icon name="check"/>No external emails, accounting writes, customer contact, or technician alerts</li><li><Icon name="check"/>Downloadable synthetic action log</li><li><Icon name="alert"/>Production needs tenant isolation, OAuth token encryption, durable audit logs, opt-out and consent handling, retries, role-based approvals, backups, and monitored delivery failures</li></ul></section>
    <section className="panel danger-panel"><SectionHeader title="Reset synthetic demo" detail="This only resets MarginDesk’s fictional browser records. It cannot affect shop software."/><button className="button secondary" onClick={resetDemo}>Reset all synthetic records</button></section>
  </>;
}
