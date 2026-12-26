import type { Agreement, DraftMessage, ShopData } from '../types';
import { agreementAnalysis, draftAgreement, money, shortDate } from '../domain';
import { SectionHeader, Status, ViewHeader } from '../ui';

function AgreementRow({ agreement, openDraft }: { agreement: Agreement; openDraft: (draft: DraftMessage) => void }) {
  const analysis = agreementAnalysis(agreement); const unhealthy = analysis.marginPercent < 35;
  return <div className="tr"><span data-label="Agreement"><strong>{agreement.id}</strong><small>{agreement.customer}</small></span><span data-label="Renewal">{shortDate(agreement.renewalOn)}</span><span data-label="Revenue" className="amount">{money(agreement.revenue)}</span><span data-label="Cost" className="amount">{money(analysis.cost)}</span><span data-label="Margin"><Status tone={analysis.marginPercent < 0 ? 'bad' : unhealthy ? 'warn' : 'good'}>{analysis.marginPercent}%</Status></span><span data-label="Action">{unhealthy ? <><span className="target-price">{money(analysis.targetPrice)} <small>at 35%</small></span><button className="table-action" onClick={() => openDraft(draftAgreement(agreement))}>Review proposal →</button></> : <Status tone="good">Above target</Status>}{agreement.status === 'review-queued' && <Status tone="queued">Review queued</Status>}</span></div>;
}
export function AgreementsView({ data, openDraft }: { data: ShopData; openDraft: (draft: DraftMessage) => void }) {
  const sorted = [...data.agreements].sort((a, b) => agreementAnalysis(a).marginPercent - agreementAnalysis(b).marginPercent);
  return <><ViewHeader eyebrow="04 · AGREEMENT MARGIN" title="See which agreements miss your margin target." description="Recorded labor, parts, travel, and emergency costs are compared with annual agreement revenue."/>
    <div className="formula-bar"><span>Gross margin = (annual revenue − recorded cost) ÷ annual revenue</span><span>Target price rounds up to the nearest $100 · target margin 35%</span></div>
    <section className="panel"><SectionHeader title="Agreement economics" detail="Price proposals are internal and require management review; renewal terms may limit increases." badge={`${data.agreements.filter((a) => agreementAnalysis(a).marginPercent < 35).length} below target`}/>
      <div className="data-table agreement-table"><div className="tr header"><span>Agreement / customer</span><span>Renewal</span><span>Annual revenue</span><span>Recorded cost</span><span>Gross margin</span><span>Proposal</span></div>
      {sorted.map((a) => <AgreementRow key={a.id} agreement={a} openDraft={openDraft}/>)}</div>
    </section>
  </>;
}
