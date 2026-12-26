import type { ShopData } from '../types';
import { daysBetween, money, shortDate } from '../domain';
import { SectionHeader, Status, ViewHeader } from '../ui';
export function PartsView({ data, receivePart }: { data: ShopData; receivePart: (id: string) => void }) {
  return <><ViewHeader eyebrow="03 · PARTS & PURCHASING" title="Keep parts from silently stopping jobs." description="Link vendor promises to affected work. Recording receipt unblocks the related job and adds it to dispatch planning."/>
    <div className="inline-note"><strong>Receiving has a downstream effect.</strong> It is a demo state change, not a vendor or inventory transaction. Verify physical receipt before using this action.</div>
    <section className="panel"><SectionHeader title="Open purchase orders" detail="Late means the recorded expected date has passed without receipt." badge={`${data.parts.filter((p) => p.status === 'late').length} late`}/>
      <div className="data-table"><div className="tr header"><span>PO / vendor</span><span>Item</span><span>Linked job</span><span>Expected</span><span>Cost</span><span>Action</span></div>
        {data.parts.map((part) => <div className="tr" key={part.id}><span data-label="PO"><strong>{part.id}</strong><small>{part.po} · {part.vendor}</small></span><span data-label="Item">{part.item}</span><span data-label="Job">{part.jobId}<small>{data.jobs.find((j) => j.id === part.jobId)?.customer || 'Linked future work'}</small></span><span data-label="Expected"><Status tone={part.status === 'late' ? 'bad' : part.status === 'received' ? 'good' : 'neutral'}>{part.status === 'received' ? `Received ${shortDate(part.receivedOn!)}` : part.status === 'late' ? `${daysBetween(part.expectedOn)} days late` : shortDate(part.expectedOn)}</Status><small>Expected {shortDate(part.expectedOn)}</small></span><span data-label="Cost" className="amount">{money(part.cost)}</span><span data-label="Action">{part.status !== 'received' ? <button className="table-action" onClick={() => receivePart(part.id)}>Record received →</button> : <Status tone="good">Job unblocked</Status>}</span></div>)}
      </div>
    </section>
  </>;
}
