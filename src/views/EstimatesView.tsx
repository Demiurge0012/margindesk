import type { DraftMessage, ShopData } from '../types';
import { daysBetween, money, shortDate } from '../domain';
import { EmptyState, SectionHeader, Status, ViewHeader } from '../ui';

export function EstimatesView({ data, openDraft, markWon }: { data: ShopData; openDraft: (draft: DraftMessage) => void; markWon: (id: string) => void }) {
  const open = data.estimates.filter((e) => e.status === 'sent' || e.status === 'follow-up-queued');
  return <><ViewHeader eyebrow="02 · ESTIMATE FOLLOW-UP" title="Do not let quoted work go quiet." description="Age, last contact, value, and next action in one queue. Closing a won estimate creates a dispatch request."/>
    <div className="inline-note"><strong>No AI “win probability.”</strong> The desk tracks observable age and follow-ups instead of guessing why a customer has not replied.</div>
    <section className="panel"><SectionHeader title="Open estimates" detail="Sorted by the last recorded contact, oldest first." badge={`${open.length} open`}/>
      {open.length === 0 ? <EmptyState title="No open estimates" detail="Won and lost estimates are out of the follow-up queue."/> : <div className="data-table"><div className="tr header"><span>Estimate / customer</span><span>Scope</span><span>Age / last contact</span><span>Amount</span><span>Next action</span></div>
        {open.sort((a, b) => a.lastContactOn.localeCompare(b.lastContactOn)).map((estimate) => <div className="tr" key={estimate.id}><span data-label="Estimate"><strong>{estimate.id}</strong><small>{estimate.customer}</small></span><span data-label="Scope">{estimate.title}<small>Sent {shortDate(estimate.sentOn)}</small></span><span data-label="Age"><Status tone={daysBetween(estimate.sentOn) > 10 ? 'warn' : 'neutral'}>{daysBetween(estimate.sentOn)} days old</Status><small>Last contact {shortDate(estimate.lastContactOn)}</small></span><span data-label="Amount" className="amount">{money(estimate.amount)}</span><span data-label="Action">{estimate.status === 'follow-up-queued' && <Status tone="queued">Follow-up queued</Status>}<button className="table-action" onClick={() => openDraft({ kind: 'estimate', title: `Estimate follow-up · ${estimate.id}`, recipient: `${estimate.customer} decision-maker`, subject: `Following up on ${estimate.id} · ${estimate.title}`, actionLabel: 'Queue estimate follow-up', body: `Hello,\n\nWe wanted to follow up on estimate ${estimate.id} for ${estimate.title}, sent ${shortDate(estimate.sentOn)} for ${money(estimate.amount)}.\n\nAre there any scope, scheduling, or approval questions our team can answer? If your plans have changed, a quick update is helpful either way.\n\nThank you.` })}>Review follow-up →</button><button className="text-action" onClick={() => markWon(estimate.id)}>Mark won</button></span></div>)}
      </div>}
    </section>
  </>;
}
