import { useState } from 'react';
import type { DispatchRequest, PlanningDetails, ShopData } from '../types';
import { formatHour, money, recommendDispatch } from '../domain';
import { SectionHeader, Status, ViewHeader } from '../ui';

function PlanningForm({ data, request, confirm }: { data: ShopData; request: DispatchRequest; confirm: (id: string, details: PlanningDetails) => void }) {
  const [site, setSite] = useState('');
  const [cost, setCost] = useState('');
  const [skill, setSkill] = useState(request.requiredSkill === 'Skill to be confirmed' ? '' : request.requiredSkill);
  const [hours, setHours] = useState('');
  const [travel, setTravel] = useState('');
  const [dueHour, setDueHour] = useState('');
  const [poRequired, setPoRequired] = useState(true);
  const [poReceived, setPoReceived] = useState(false);
  const [poReference, setPoReference] = useState('');
  const skills = [...new Set(data.technicians.flatMap((tech) => tech.skills))].sort();
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    confirm(request.id, { site, estimatedCost: Number(cost), requiredSkill: skill, estimatedHours: Number(hours), travelMinutes: Number(travel), dueHour: Number(dueHour), poRequired, poReceived, poReference });
  }
  return <details className="planning-review"><summary>Review job planning</summary><form onSubmit={submit}>
    <p className="planning-note">This accepted estimate needs confirmed job details before a slot can be assigned. Nothing is sent to a technician.</p>
    <label>Confirmed job site<input value={site} onChange={(e) => setSite(e.target.value)} required minLength={3} autoComplete="off" placeholder="Street, store, or site name"/></label>
    <label>Required skill<select value={skill} onChange={(e) => setSkill(e.target.value)} required><option value="">Select a trade</option>{skills.map((trade) => <option key={trade}>{trade}</option>)}</select></label>
    <div className="planning-grid"><label>Planned job cost ($)<input aria-label={`Planned cost for ${request.jobId}`} type="number" min="0" step="0.01" required value={cost} onChange={(e) => setCost(e.target.value)} placeholder="Confirm recorded cost"/></label><label>Estimated work (hours)<input aria-label={`Estimated hours for ${request.jobId}`} type="number" min="0.25" max="24" step="0.25" required value={hours} onChange={(e) => setHours(e.target.value)}/></label><label>Travel (minutes)<input aria-label={`Travel minutes for ${request.jobId}`} type="number" min="0" max="240" step="1" required value={travel} onChange={(e) => setTravel(e.target.value)}/></label><label>Requested finish (24-hour)<input aria-label={`Requested finish for ${request.jobId}`} type="number" min="0" max="23.75" step="0.25" required value={dueHour} onChange={(e) => setDueHour(e.target.value)}/></label></div>
    <label className="check-row"><input type="checkbox" checked={poRequired} onChange={(e) => { setPoRequired(e.target.checked); if (!e.target.checked) { setPoReceived(false); setPoReference(''); } }}/> Customer PO required before billing</label>
    {poRequired && <label className="check-row"><input type="checkbox" checked={poReceived} onChange={(e) => setPoReceived(e.target.checked)}/> Customer PO is already on file</label>}
    {poRequired && poReceived && <label>Customer PO reference<input value={poReference} onChange={(e) => setPoReference(e.target.value)} required autoComplete="off"/></label>}
    <button className="button primary" type="submit">Confirm planning →</button>
  </form></details>;
}

function lateBy(hours: number): string {
  const minutes = Math.round(hours * 60);
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

export function DispatchView({ data, assign, confirmPlanning }: { data: ShopData; assign: (id: string) => void; confirmPlanning: (id: string, details: PlanningDetails) => void }) {
  return <><ViewHeader eyebrow="05 · DISPATCH EXCEPTIONS" title="Keep the schedule workable." description="Use recorded technician skills and assigned hours. Review the recommendation; the dispatcher makes the final call."/>
    <section className="dispatch-board"><div className="hours-header"><span>Technician</span>{[8, 10, 12, 14, 16].map((h) => <span key={h}>{formatHour(h).replace(':00', '')}</span>)}</div>
      {data.technicians.map((tech) => <div className="tech-row" key={tech.id}><div className="tech-name"><span className="tech-avatar" style={{ background: tech.color }}>{tech.name[0]}</span><span><strong>{tech.name}</strong><small>{tech.skills.join(' · ')}</small></span></div><div className="timeline">{data.appointments.filter((a) => a.techId === tech.id).map((a) => <div key={a.id} className={`appointment ${a.windowEndHour && a.endHour > a.windowEndHour ? 'late' : ''}`} style={{ left: `${Math.max(0, (a.startHour - 8) / 10 * 100)}%`, width: `${Math.min(100, (a.endHour - a.startHour) / 10 * 100)}%` }}><strong>{a.jobId}</strong><span>{formatHour(a.startHour)} · {a.location}</span>{a.windowEndHour && a.endHour > a.windowEndHour && <small>Window missed</small>}</div>)}</div></div>)}
    </section>
    <section className="panel"><SectionHeader title="Unassigned requests" detail="Recommendations use required skills, assigned hours, travel, requested windows, and a 5 PM regular-hours boundary." badge={`${data.dispatchQueue.length} queued`}/>
      {data.dispatchQueue.length === 0 ? <div className="empty-state"><h3>Dispatch queue is clear</h3><p>New unassigned requests will appear here.</p></div> : <div className="request-grid">{data.dispatchQueue.map((request) => {
        const slot = request.planningReview ? null : recommendDispatch(request, data.technicians, data.appointments);
        const tech = slot && data.technicians.find((t) => t.id === slot.techId)!;
        const missesWindow = Boolean(slot && slot.finishHour > request.dueHour);
        return <article className="request-card" key={request.id}><div className="request-card-top">{request.planningReview ? <Status tone="warn">Planning needs confirmation</Status> : <Status tone={request.dueHour <= 14 ? 'bad' : 'warn'}>Due by {formatHour(request.dueHour)}</Status>}<span>{request.requiredSkill}</span></div><h3>{request.customer}</h3><small className="request-job">{request.jobId || request.id}</small><p>{request.title}</p>
          {request.planningReview ? <dl><div><dt>Next step</dt><dd>Confirm the job site, skill, cost, hours, and PO status.</dd></div><div><dt>Estimated value</dt><dd>{money(data.jobs.find((j) => j.id === request.jobId)?.amount || 0)}</dd></div></dl> : <><dl><div><dt>Site</dt><dd>{request.location}</dd></div><div><dt>Estimated work</dt><dd>{request.estimatedHours} hours</dd></div><div><dt>Next fitting tech</dt><dd>{tech!.name}, {formatHour(slot!.startHour)}</dd></div><div><dt>Timing</dt><dd className={missesWindow || slot!.overtime ? 'deadline-warning' : ''}>{slot!.overtime ? 'Overtime required' : 'Regular hours'}{missesWindow && ` · finishes ${lateBy(slot!.finishHour - request.dueHour)} after requested window`}</dd></div></dl><button className="button secondary" onClick={() => assign(request.id)}>Review recommendation & assign</button></>}
          {request.planningReview && <PlanningForm data={data} request={request} confirm={confirmPlanning}/>}
        </article>;
      })}</div>}
    </section>
    <p className="safe-footnote">Assignments occur only in synthetic demo data. No technician notification, routing service, or live schedule is connected.</p>
  </>;
}
