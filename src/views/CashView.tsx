import { daysBetween, jobBlocker, money, shortDate, draftInvoice, draftPoRequest, draftReminder } from '../domain';
import type { DraftMessage, Job, ShopData } from '../types';
import { EmptyState, SectionHeader, Status, ViewHeader } from '../ui';

function PoReceipt({ job, recordPo }: { job: Job; recordPo: (jobId: string, reference: string) => void }) {
  return <details className="record-po"><summary>Record customer PO</summary><form onSubmit={(event) => { event.preventDefault(); recordPo(job.id, new FormData(event.currentTarget).get('poReference')?.toString() || ''); }}><label>Customer PO reference<input name="poReference" aria-label={`Customer PO reference for ${job.id}`} required autoComplete="off" placeholder="Enter the supplied reference"/></label><button className="table-action" type="submit">Save customer PO</button><small>Records the reference in this demo only; does not issue the invoice.</small></form></details>;
}

export function CashView({ data, openDraft, recordPo }: { data: ShopData; openDraft: (draft: DraftMessage) => void; recordPo: (jobId: string, reference: string) => void }) {
  const ready = data.jobs.filter((j) => jobBlocker(j, data.parts) === 'Needs invoice');
  const blocked = data.jobs.filter((j) => jobBlocker(j, data.parts) === 'Needs customer PO');
  const drafts = data.jobs.filter((j) => j.invoiceId && data.invoices.some((i) => i.id === j.invoiceId && i.status === 'draft'));
  const overdue = data.invoices.filter((i) => i.status !== 'paid' && i.status !== 'draft' && daysBetween(i.dueOn) > 0);
  const openInvoices = data.invoices.filter((i) => i.status !== 'paid' && i.status !== 'draft');
  return <><ViewHeader eyebrow="01 · CASH & CLOSEOUT" title="Move finished work to cash." description="Find stopped billing and prepare the next action. Nothing touches accounting without office approval."/>
    <section className="panel"><SectionHeader title="Completed jobs" detail="Job amount is used as the billing amount. Parts and customer PO blockers are checked first." badge={`${ready.length + blocked.length} need action`}/>
      {ready.length + blocked.length === 0 ? <EmptyState title="No closeout exceptions" detail="New completed jobs will appear here if billing is blocked."/> : <div className="data-table"><div className="tr header"><span>Job / customer</span><span>Scope</span><span>Completed</span><span>Amount</span><span>Status / action</span></div>
        {[...ready, ...blocked].map((job) => <div className="tr" key={job.id}><span data-label="Job"><strong>{job.id}</strong><small>{job.customer} · {job.site}</small></span><span data-label="Scope">{job.description}</span><span data-label="Completed">{shortDate(job.completedOn!)}</span><span data-label="Amount" className="amount">{money(job.amount)}</span><span data-label="Action"><Status tone={job.poRequired && !job.poReceived ? 'warn' : 'good'}>{jobBlocker(job, data.parts)}</Status><button className="table-action" onClick={() => openDraft(job.poRequired && !job.poReceived ? draftPoRequest(job) : draftInvoice(job))}>{job.poRequired && !job.poReceived ? 'Prepare PO request →' : 'Prepare invoice →'}</button>{job.poRequired && !job.poReceived && <PoReceipt job={job} recordPo={recordPo}/>}</span></div>)}
      </div>}
    </section>
    {drafts.length > 0 && <section className="panel"><SectionHeader title="Draft invoices awaiting approval" detail="Recorded only in this demo, not issued to an accounting system."/>
      <div className="data-table">{drafts.map((job) => { const invoice = data.invoices.find((i) => i.id === job.invoiceId)!; return <div className="tr" key={job.id}><span data-label="Invoice"><strong>{invoice.id}</strong><small>{job.customer}</small></span><span data-label="Scope">{job.description}</span><span data-label="Amount" className="amount">{money(invoice.amount)}</span><span data-label="Action"><button className="table-action" onClick={() => openDraft(draftInvoice(job))}>Review and approve →</button></span></div>; })}</div>
    </section>}
    <section className="panel"><SectionHeader title="Overdue receivables" detail="Age comes from the recorded due date, not an AI estimate." badge={`${overdue.length} overdue`}/>
      <div className="data-table"><div className="tr header"><span>Invoice / customer</span><span>Due</span><span>Overdue</span><span>Amount</span><span>Follow-up</span></div>
        {overdue.map((invoice) => <div className="tr" key={invoice.id}><span data-label="Invoice"><strong>{invoice.id}</strong><small>{invoice.customer}</small></span><span data-label="Due">{shortDate(invoice.dueOn)}</span><span data-label="Age"><Status tone="bad">{daysBetween(invoice.dueOn)} days</Status></span><span data-label="Amount" className="amount">{money(invoice.amount)}</span><span data-label="Action"><button className="table-action" onClick={() => openDraft(draftReminder(invoice))}>{invoice.status === 'reminder-queued' ? 'Review queued reminder →' : 'Prepare reminder →'}</button></span></div>)}
      </div>
    </section>
    <section className="panel"><SectionHeader title="Open receivables" detail="Issued invoices and their recorded status. Drafts stay in the approval queue above until approved." badge={`${openInvoices.length} issued`}/>
      <div className="data-table"><div className="tr header"><span>Invoice</span><span>Customer / job</span><span>Issued</span><span>Due</span><span>Status</span></div>
      {openInvoices.map((invoice) => <div className="tr" key={invoice.id}><span data-label="Invoice"><strong>{invoice.id}</strong><small>{money(invoice.amount)}</small></span><span data-label="Customer / job">{invoice.customer}<small>{invoice.jobId}</small></span><span data-label="Issued">{invoice.issuedOn ? shortDate(invoice.issuedOn) : '—'}</span><span data-label="Due">{shortDate(invoice.dueOn)}</span><span data-label="Status">{invoice.status === 'reminder-queued' ? <Status tone="queued">Reminder queued</Status> : daysBetween(invoice.dueOn) > 0 ? <Status tone="bad">Overdue</Status> : <Status tone="neutral">Awaiting due date</Status>}</span></div>)}</div>
    </section>
  </>;
}
