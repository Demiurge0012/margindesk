import { useEffect, useRef, useState } from 'react';
import { demoData } from './demo';
import { approveInvoice, assignDispatch, getMetrics, markEstimateWon, markPoRequested, prepareInvoice, queueAgreementReview, queueEstimateFollowup, queueInvoiceReminder, receivePart } from './domain';
import type { Area, DraftMessage, ShopData } from './types';
import { loadShop, saveShop } from './storage';
import { Icon } from './ui';
import { DraftDrawer } from './DraftDrawer';
import { TodayView } from './views/TodayView';
import { CashView } from './views/CashView';
import { EstimatesView } from './views/EstimatesView';
import { PartsView } from './views/PartsView';
import { AgreementsView } from './views/AgreementsView';
import { DispatchView } from './views/DispatchView';
import { ConnectionsView } from './views/ConnectionsView';
import './styles.css';

type View = 'today' | Area | 'connections';
const nav: { id: Area; label: string; icon: string }[] = [
  { id: 'cash', label: 'Cash & closeout', icon: 'cash' }, { id: 'estimates', label: 'Estimates', icon: 'estimate' },
  { id: 'parts', label: 'Parts & purchasing', icon: 'parts' }, { id: 'agreements', label: 'Agreements', icon: 'agreement' }, { id: 'dispatch', label: 'Dispatch', icon: 'dispatch' },
];
export default function App() {
  const [data, setData] = useState<ShopData>(loadShop);
  const [view, setView] = useState<View>('today');
  const [pending, setPending] = useState<DraftMessage | null>(null);
  const [toast, setToast] = useState(''); const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const metrics = getMetrics(data);
  useEffect(() => { saveShop(data); }, [data]);
  function notify(message: string) { setToast(message); if (toastTimer.current) clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(''), 6500); }
  function update(action: (current: ShopData) => ShopData, message: string) { setData((current) => action(current)); notify(message); }
  function openDraft(draft: DraftMessage) { const id = draft.title.split(' · ')[1]; setPending({ ...draft, body: data.draftOverrides?.[`${draft.kind}:${id}`] || draft.body }); }
  function commitDraft(body: string) {
    if (!pending) return;
    const id = pending.title.split(' · ')[1];
    const messages: Record<DraftMessage['kind'], string> = { po: 'PO request queued for office review; no email was sent.', invoice: 'Invoice state updated in demo only; accounting was not changed.', reminder: 'Payment reminder queued for review; no email was sent.', estimate: 'Estimate follow-up queued for review; no email was sent.', agreement: 'Agreement proposal queued for internal review; no customer was contacted.' };
    update((current) => {
      let result: ShopData;
      if (pending.kind === 'invoice') { const job = current.jobs.find((j) => j.id === id); result = job?.invoiceId ? approveInvoice(current, job.invoiceId) : prepareInvoice(current, id); }
      else if (pending.kind === 'po') result = markPoRequested(current, id);
      else if (pending.kind === 'reminder') result = queueInvoiceReminder(current, id);
      else if (pending.kind === 'estimate') result = queueEstimateFollowup(current, id);
      else result = queueAgreementReview(current, id);
      result.draftOverrides = { ...current.draftOverrides, [`${pending.kind}:${id}`]: body };
      return result;
    }, messages[pending.kind]);
    setPending(null);
  }
  return <div className="app-shell"><aside className="sidebar"><a className="wordmark" href="#" onClick={(e) => { e.preventDefault(); setView('today'); }} aria-label="MarginDesk home"><span className="brand-icon"><svg viewBox="0 0 28 28" fill="none"><path d="M3 20V9l11-6 11 6v11M8 22V13l6-4 6 4v9M3 24h22M12 17h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span>margin<strong>desk</strong><small>HVAC/R SHOP OPERATIONS</small></span></a>
    <div className="workspace-chip"><span className="workspace-avatar">CS</span><span><strong>Cedar Service Co.</strong><small>Synthetic demo workspace</small></span><span className="live-dot"/></div>
    <span className="nav-section-label">WORKSPACE</span>
    <nav className="main-nav" aria-label="Main navigation"><button aria-label="Today" className={view === 'today' ? 'selected' : ''} onClick={() => setView('today')}><Icon name="grid"/><span>Today</span>{metrics.actionCount > 0 && <em>{metrics.actionCount}</em>}</button>{nav.map((item) => <button key={item.id} aria-label={item.label} className={view === item.id ? 'selected' : ''} onClick={() => setView(item.id)}><Icon name={item.icon}/><span>{item.label}</span></button>)}</nav>
    <div className="sidebar-bottom"><button className={view === 'connections' ? 'selected' : ''} onClick={() => setView('connections')}><Icon name="settings"/><span>Connections & controls</span></button><div className="demo-badge"><span className="live-dot"/><span><strong>Local synthetic demo</strong><small>No live shop connections</small></span></div></div>
  </aside><main className="main">
    <header className="topbar"><div><span className="status-dot"/>Demo office <span className="topbar-divider">/</span> Saturday, December 26, 2026</div><div className="topbar-right"><span>Human approval required</span><span className="person-avatar">OP</span></div></header>
    <div className="content">{view === 'today' && <TodayView data={data} goTo={setView} notify={notify}/>} {view === 'cash' && <CashView data={data} openDraft={openDraft}/>} {view === 'estimates' && <EstimatesView data={data} openDraft={openDraft} markWon={(id) => update((c) => markEstimateWon(c, id), `${id} marked won in demo; its job was added to dispatch planning.`)}/>} {view === 'parts' && <PartsView data={data} receivePart={(id) => { if (window.confirm(`Record ${id} as received in demo? Verify physical receipt first. This will move its linked job into dispatch planning.`)) update((c) => receivePart(c, id), `${id} received in demo; the linked job is ready for dispatch planning.`); }}/>} {view === 'agreements' && <AgreementsView data={data} openDraft={openDraft}/>} {view === 'dispatch' && <DispatchView data={data} assign={(id) => { if (window.confirm(`Assign ${id} to the recommended slot in demo only? No technician will be notified.`)) update((c) => assignDispatch(c, id), `${id} assigned in demo; no live schedule or technician was notified.`); }}/>} {view === 'connections' && <ConnectionsView resetDemo={() => { if (window.confirm('Reset all synthetic MarginDesk demo records? This cannot affect real shop systems.')) { setData(structuredClone(demoData)); setPending(null); notify('Synthetic demo reset to its original records.'); } }}/>}</div>
    <footer><strong>MarginDesk</strong> keeps follow-up from falling through the cracks. <span>Human decisions stay human.</span></footer>
  </main>{pending && <DraftDrawer draft={pending} onClose={() => setPending(null)} onCommit={commitDraft} notify={notify}/>} {toast && <div className="toast" role="status"><Icon name="check" size={17}/>{toast}<button aria-label="Dismiss notification" onClick={() => setToast('')}><Icon name="close" size={15}/></button></div>}</div>;
}
