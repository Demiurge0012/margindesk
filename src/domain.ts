import { DEMO_NOW_HOUR, DEMO_TODAY } from './demo';
import type { Agreement, Appointment, Area, DispatchRequest, DraftMessage, Job, PartOrder, PlanningDetails, ShopData, Technician } from './types';

export const money = (value: number): string => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }).format(value);
export const shortDate = (value: string): string => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
export function daysBetween(from: string, to: string = DEMO_TODAY): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}
function addDays(value: string, count: number): string {
  const date = new Date(`${value}T00:00:00Z`); date.setUTCDate(date.getUTCDate() + count); return date.toISOString().slice(0, 10);
}
export function formatHour(hour: number): string {
  const h = Math.floor(hour); const mins = Math.round((hour - h) * 60);
  return `${h % 12 || 12}:${String(mins).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}
function withActivity(data: ShopData, area: Area, text: string): ShopData {
  return { ...data, activities: [{ id: `ACT-${data.activities.length + 100}`, area, text, at: '2026-12-26T10:30:00' }, ...data.activities] };
}
export function jobBlocker(job: Job, parts: PartOrder[]): string | null {
  if (job.invoiceId) return null;
  const part = parts.find((p) => p.id === job.partPoId);
  if (part && part.status !== 'received') return `Blocked by ${part.id}`;
  if (job.poRequired && !job.poReceived) return 'Needs customer PO';
  if (job.status === 'completed') return 'Needs invoice';
  return null;
}
export interface Metrics { openAr: number; overdueAr: number; readyToInvoice: number; draftApprovals: number; openEstimates: number; lateParts: number; lateDispatch: number; agreementUplift: number; actionCount: number; }
export function getMetrics(data: ShopData): Metrics {
  const open = data.invoices.filter((i) => i.status === 'sent' || i.status === 'reminder-queued');
  const ready = data.jobs.filter((j) => jobBlocker(j, data.parts) === 'Needs invoice');
  const agreementUplift = data.agreements.reduce((sum, a) => sum + Math.max(0, agreementAnalysis(a).targetPrice - a.revenue), 0);
  const actionCount = data.jobs.filter((j) => jobBlocker(j, data.parts)).length + open.filter((i) => daysBetween(i.dueOn) > 0).length + data.estimates.filter((e) => (e.status === 'sent' || e.status === 'follow-up-queued') && daysBetween(e.lastContactOn) >= 5).length + data.parts.filter((p) => p.status === 'late').length + data.agreements.filter((a) => agreementAnalysis(a).marginPercent < 35).length + data.invoices.filter((i) => i.status === 'draft').length + data.dispatchQueue.length;
  return {
    openAr: open.reduce((s, i) => s + i.amount, 0), overdueAr: open.filter((i) => daysBetween(i.dueOn) > 0).reduce((s, i) => s + i.amount, 0),
    readyToInvoice: ready.reduce((s, j) => s + j.amount, 0), draftApprovals: data.invoices.filter((i) => i.status === 'draft').length, openEstimates: data.estimates.filter((e) => e.status === 'sent' || e.status === 'follow-up-queued').reduce((s, e) => s + e.amount, 0),
    lateParts: data.parts.filter((p) => p.status === 'late').length,
    lateDispatch: data.appointments.filter((a) => a.windowEndHour && a.endHour > a.windowEndHour).length,
    agreementUplift, actionCount,
  };
}
export function agreementAnalysis(a: Agreement, targetMargin = 0.35): { cost: number; marginPercent: number; targetPrice: number; uplift: number } {
  if (targetMargin <= 0 || targetMargin >= 1) throw new Error('Target margin must be between 0 and 100%.');
  const cost = a.laborHours * a.hourlyCost + a.partsCost + a.travelCost + a.emergencyCost;
  const rawTarget = cost / (1 - targetMargin);
  const targetPrice = Math.max(a.revenue, Math.ceil(rawTarget / 100) * 100);
  return { cost, marginPercent: Math.round(((a.revenue - cost) / a.revenue) * 1000) / 10, targetPrice, uplift: Math.round(((targetPrice / a.revenue) - 1) * 1000) / 10 };
}
export function prepareInvoice(data: ShopData, jobId: string): ShopData {
  const job = data.jobs.find((j) => j.id === jobId);
  if (!job) throw new Error('Job not found.');
  const blocker = jobBlocker(job, data.parts);
  if (blocker === 'Needs customer PO' || blocker?.startsWith('Blocked by')) throw new Error(`Cannot prepare invoice: ${blocker}.`);
  if (blocker !== 'Needs invoice') throw new Error('This job is not ready for a new invoice.');
  const used = data.invoices.map((i) => Number(i.id.replace(/\D/g, '')));
  const invoiceId = `INV-${Math.max(...used) + 1}`;
  return withActivity({
    ...data,
    jobs: data.jobs.map((j) => j.id === jobId ? { ...j, invoiceId } : j),
    invoices: [{ id: invoiceId, jobId, customer: job.customer, amount: job.amount, dueOn: addDays(DEMO_TODAY, 30), status: 'draft' }, ...data.invoices],
  }, 'cash', `${invoiceId} drafted from ${jobId}; office approval still required.`);
}
export function approveInvoice(data: ShopData, invoiceId: string): ShopData {
  const invoice = data.invoices.find((i) => i.id === invoiceId);
  if (!invoice || invoice.status !== 'draft') throw new Error('Only a draft invoice can be approved.');
  return withActivity({ ...data, invoices: data.invoices.map((i) => i.id === invoiceId ? { ...i, status: 'sent', issuedOn: DEMO_TODAY, lastContactOn: DEMO_TODAY } : i) }, 'cash', `${invoiceId} recorded as issued in the demo. No accounting system was changed.`);
}
export function queueInvoiceReminder(data: ShopData, invoiceId: string): ShopData {
  const invoice = data.invoices.find((i) => i.id === invoiceId);
  if (!invoice || (invoice.status !== 'sent' && invoice.status !== 'reminder-queued')) throw new Error('Only an open invoice can be followed up.');
  return withActivity({ ...data, invoices: data.invoices.map((i) => i.id === invoiceId ? { ...i, status: 'reminder-queued', reminderQueuedOn: DEMO_TODAY } : i) }, 'cash', `Reminder for ${invoiceId} queued for office review; nothing was sent.`);
}
export function recordCustomerPo(data: ShopData, jobId: string, reference: string): ShopData {
  const job = data.jobs.find((j) => j.id === jobId);
  if (!job || !job.poRequired || job.poReceived) throw new Error('This job has no outstanding customer PO.');
  if (!reference.trim()) throw new Error('Enter the customer PO reference before recording it.');
  return withActivity({ ...data, jobs: data.jobs.map((j) => j.id === jobId ? { ...j, poReceived: true, poReference: reference.trim() } : j) }, 'cash', `Customer PO reference recorded for ${jobId} in the demo; job can proceed through invoice approval.`);
}

export function markPoRequested(data: ShopData, jobId: string): ShopData {
  const job = data.jobs.find((j) => j.id === jobId);
  if (!job || job.poReceived) throw new Error('This job has no outstanding PO request.');
  return withActivity(data, 'cash', `PO request for ${jobId} queued for office review; job remains blocked.`);
}
export function queueEstimateFollowup(data: ShopData, estimateId: string): ShopData {
  const estimate = data.estimates.find((e) => e.id === estimateId);
  if (!estimate || (estimate.status !== 'sent' && estimate.status !== 'follow-up-queued')) throw new Error('Estimate is no longer open.');
  return withActivity({ ...data, estimates: data.estimates.map((e) => e.id === estimateId ? { ...e, status: 'follow-up-queued', followUpQueuedOn: DEMO_TODAY } : e) }, 'estimates', `${estimateId} follow-up queued for office approval; nothing was sent.`);
}
export function markEstimateWon(data: ShopData, estimateId: string): ShopData {
  const estimate = data.estimates.find((e) => e.id === estimateId);
  if (!estimate || (estimate.status !== 'sent' && estimate.status !== 'follow-up-queued')) throw new Error('Estimate is no longer open.');
  const jobId = `JOB-${estimate.id.replace(/\D/g, '')}`;
  return withActivity({
    ...data,
    estimates: data.estimates.map((e) => e.id === estimateId ? { ...e, status: 'won' } : e),
    jobs: [{ id: jobId, customer: estimate.customer, site: 'Site to be confirmed', description: estimate.title, amount: estimate.amount, cost: 0, status: 'ready-to-schedule', poRequired: true, poReceived: false }, ...data.jobs],
    dispatchQueue: [{ id: `REQ-${jobId}`, jobId, customer: estimate.customer, title: estimate.title, location: 'Site to be confirmed', requiredSkill: estimate.requiredSkill || 'Skill to be confirmed', estimatedHours: 4, travelMinutes: 30, dueHour: 17, planningReview: true }, ...data.dispatchQueue],
  }, 'estimates', `${estimateId} marked won; ${jobId} added to dispatch planning.`);
}
export function receivePart(data: ShopData, partId: string): ShopData {
  const part = data.parts.find((p) => p.id === partId);
  if (!part || part.status === 'received') throw new Error('Part order is already received or missing.');
  const job = data.jobs.find((j) => j.id === part.jobId);
  const shouldQueue = Boolean(job && !data.dispatchQueue.some((q) => q.jobId === job.id));
  return withActivity({
    ...data,
    parts: data.parts.map((p) => p.id === partId ? { ...p, status: 'received', receivedOn: DEMO_TODAY } : p),
    jobs: data.jobs.map((j) => j.id === part.jobId ? { ...j, status: 'ready-to-schedule' } : j),
    dispatchQueue: job && shouldQueue ? [{ id: `REQ-${job.id}`, jobId: job.id, customer: job.customer, title: job.description, location: job.site, requiredSkill: part.requiredSkill || 'Skill to be confirmed', estimatedHours: 2, travelMinutes: 30, dueHour: 17, planningReview: part.requiredSkill ? undefined : true }, ...data.dispatchQueue] : data.dispatchQueue,
  }, 'parts', `${part.id} marked received in demo; ${part.jobId} ${job ? 'added to dispatch planning' : 'unblocked'}.`);
}
export function confirmDispatchPlanning(data: ShopData, requestId: string, details: PlanningDetails): ShopData {
  const request = data.dispatchQueue.find((q) => q.id === requestId);
  if (!request || !request.planningReview || !request.jobId) throw new Error('This request does not need a new planning review.');
  const site = details.site.trim();
  if (site.length < 3 || site === 'Site to be confirmed') throw new Error('Confirm the job site before assigning a technician.');
  if (!Number.isFinite(details.estimatedCost) || details.estimatedCost < 0) throw new Error('Planned job cost must be zero or greater.');
  if (!details.requiredSkill || !data.technicians.some((t) => t.skills.includes(details.requiredSkill))) throw new Error('Select a required skill from the technician records.');
  if (!Number.isFinite(details.estimatedHours) || details.estimatedHours <= 0 || details.estimatedHours > 24) throw new Error('Estimated work must be greater than zero and no more than 24 hours.');
  if (!Number.isFinite(details.travelMinutes) || details.travelMinutes < 0 || details.travelMinutes > 240) throw new Error('Travel time must be between 0 and 240 minutes.');
  if (!Number.isFinite(details.dueHour) || details.dueHour < 0 || details.dueHour > 23.75) throw new Error('The requested window must be within the day.');
  if (details.poReceived && (!details.poRequired || !details.poReference.trim())) throw new Error('Record the customer PO reference when a PO is already on file.');
  const job = data.jobs.find((j) => j.id === request.jobId);
  if (!job) throw new Error('The accepted job record is missing.');
  return withActivity({
    ...data,
    jobs: data.jobs.map((j) => j.id === request.jobId ? { ...j, site, cost: details.estimatedCost, poRequired: details.poRequired, poReceived: details.poRequired && details.poReceived, poReference: details.poRequired && details.poReceived ? details.poReference.trim() : undefined } : j),
    dispatchQueue: data.dispatchQueue.map((q) => q.id === requestId ? { ...q, location: site, planningReview: false, requiredSkill: details.requiredSkill, estimatedHours: details.estimatedHours, travelMinutes: details.travelMinutes, dueHour: details.dueHour } : q),
  }, 'dispatch', `${request.jobId} planning confirmed from ${requestId}; dispatcher approval is still required. No technician was notified.`);
}

export function queueAgreementReview(data: ShopData, agreementId: string): ShopData {
  const agreement = data.agreements.find((a) => a.id === agreementId);
  if (!agreement) throw new Error('Agreement not found.');
  return withActivity({ ...data, agreements: data.agreements.map((a) => a.id === agreementId ? { ...a, status: 'review-queued' } : a) }, 'agreements', `${agreementId} repricing draft queued for management review; nothing was sent.`);
}
export function recommendDispatch(request: DispatchRequest, technicians: Technician[], appointments: Appointment[], nowHour = DEMO_NOW_HOUR): { techId: string; startHour: number; finishHour: number; overtime: boolean } {
  const candidates = technicians.filter((t) => t.skills.includes(request.requiredSkill)).map((t) => {
    const lastHour = Math.max(0, ...appointments.filter((a) => a.techId === t.id).map((a) => a.endHour));
    const rawStart = Math.max(nowHour, lastHour) + request.travelMinutes / 60;
    const startHour = Math.ceil(rawStart * 4) / 4;
    return { techId: t.id, startHour, finishHour: startHour + request.estimatedHours, overtime: startHour + request.estimatedHours > 17 };
  }).sort((a, b) => Number(a.overtime) - Number(b.overtime) || a.finishHour - b.finishHour || a.startHour - b.startHour);
  if (!candidates.length) throw new Error(`No technician has the ${request.requiredSkill} skill.`);
  return candidates[0];
}
export function assignDispatch(data: ShopData, requestId: string): ShopData {
  const request = data.dispatchQueue.find((q) => q.id === requestId);
  if (!request) throw new Error('Dispatch request not found.');
  if (request.planningReview) throw new Error('Confirm site, skill, cost, and PO details before assigning this accepted estimate.');
  if (request.location === 'Site to be confirmed') throw new Error('Confirm the job site before assigning a technician.');
  const recommendation = recommendDispatch(request, data.technicians, data.appointments);
  const appointment: Appointment = { id: `APT-${data.appointments.length + 20}`, techId: recommendation.techId, jobId: request.jobId || request.id, title: request.title, location: request.location, startHour: recommendation.startHour, endHour: recommendation.finishHour, windowEndHour: request.dueHour };
  return withActivity({
    ...data,
    appointments: [...data.appointments, appointment],
    dispatchQueue: data.dispatchQueue.filter((q) => q.id !== requestId),
    jobs: data.jobs.map((j) => j.id === request.jobId ? { ...j, status: 'scheduled' } : j),
  }, 'dispatch', `${request.id} assigned in demo at ${formatHour(recommendation.startHour)}${recommendation.overtime ? ' with overtime warning' : ''}. No technician was notified.`);
}

export function draftInvoice(job: Job): DraftMessage {
  return { kind: 'invoice', title: `Invoice closeout · ${job.id}`, recipient: `${job.customer} billing contact`, subject: `Service invoice · ${job.id}`, actionLabel: job.invoiceId ? 'Record invoice as issued' : 'Create draft invoice', body: `Hello,\n\nWe’re preparing the invoice for ${job.description} at ${job.site}. The job reference is ${job.id}, and the recorded total is ${money(job.amount)}.\n\nPlease reply if you need any additional billing references. Our office will check the invoice before sending it.\n\nThank you.` };
}
export function draftPoRequest(job: Job): DraftMessage {
  return { kind: 'po', title: `PO blocker · ${job.id}`, recipient: `${job.customer} billing contact`, subject: `Purchase order needed for ${job.id}`, actionLabel: 'Queue PO request', body: `Hello,\n\nCould you send the purchase-order reference for ${job.description} at ${job.site} (${job.id})? Our billing team needs it to prepare the invoice. If no PO is required, please let us know.\n\nThe recorded job amount is ${money(job.amount)}. Our office will check the final invoice before sending it.\n\nThank you.` };
}
export function draftReminder(invoice: { id: string; customer: string; amount: number; dueOn: string }): DraftMessage {
  return { kind: 'reminder', title: `Payment follow-up · ${invoice.id}`, recipient: `${invoice.customer} accounts payable`, subject: `Payment status request · ${invoice.id}`, actionLabel: 'Queue payment reminder', body: `Hello,\n\nOur records show invoice ${invoice.id} for ${money(invoice.amount)} was due on ${shortDate(invoice.dueOn)}.\n\nCan you confirm its payment status? If a billing reference is missing, let us know. If payment has already been sent, please disregard this note.\n\nThank you.` };
}
export function draftEstimate(estimate: { id: string; customer: string; title: string; amount: number; sentOn: string }): DraftMessage {
  return { kind: 'estimate', title: `Estimate follow-up · ${estimate.id}`, recipient: `${estimate.customer} decision-maker`, subject: `Following up on ${estimate.id} · ${estimate.title}`, actionLabel: 'Queue estimate follow-up', body: `Hello,\n\nI’m following up on estimate ${estimate.id} for ${estimate.title}, sent ${shortDate(estimate.sentOn)} for ${money(estimate.amount)}. Would you like to move forward?\n\nIf you have questions about the scope or timing, our office can help. If your plans have changed, a quick update is appreciated.\n\nThank you.` };
}
export function draftAgreement(agreement: Agreement): DraftMessage {
  const a = agreementAnalysis(agreement);
  return { kind: 'agreement', title: `Agreement review · ${agreement.id}`, recipient: 'Internal: service manager / owner', subject: `INTERNAL REVIEW · ${agreement.customer} agreement`, actionLabel: 'Queue management review', body: `Internal proposal only — not a customer notice.\n\n${agreement.id} renews ${shortDate(agreement.renewalOn)}. Current annual revenue is ${money(agreement.revenue)} and recorded annual cost is ${money(a.cost)}, producing a ${a.marginPercent}% gross margin.\n\nAt 35% target margin, the calculated annual price is ${money(a.targetPrice)} (${a.uplift}% above current revenue). Management must verify labor hours, parts, emergency coverage, scope, and contract terms before proposing any change.` };
}
export function buildOwnerDigest(data: ShopData): string {
  const m = getMetrics(data);
  const lines = ['MARGINDESK · OWNER EXCEPTION DIGEST', 'Synthetic demo · 26 Dec 2026, 10:30 AM', '', 'Cash requiring action', `- ${money(m.readyToInvoice)} ready to draft from completed jobs`, `- ${m.draftApprovals} draft invoices awaiting office approval`, `- ${money(m.overdueAr)} overdue within ${money(m.openAr)} open receivables`, `- ${money(m.openEstimates)} in open estimates`, '', 'Operations', `- ${m.lateParts} late part orders`, `- ${data.dispatchQueue.length} unassigned dispatch requests; ${m.lateDispatch} existing appointment outside its window`, `- ${money(m.agreementUplift)} annualized price gap to the 35% target across agreements below target`, '', 'Next actions'];
  data.jobs.filter((j) => jobBlocker(j, data.parts)).forEach((j) => lines.push(`- ${j.id}: ${jobBlocker(j, data.parts)} · ${j.customer} · ${money(j.amount)}`));
  data.invoices.filter((i) => i.status === 'draft').forEach((i) => lines.push(`- ${i.id} for ${i.jobId}: draft invoice; office approval required · ${i.customer} · ${money(i.amount)}`));
  data.invoices.filter((i) => i.status !== 'draft' && i.status !== 'paid' && daysBetween(i.dueOn) > 0).forEach((i) => lines.push(`- ${i.id}: overdue ${daysBetween(i.dueOn)} days · ${i.customer} · ${money(i.amount)}`));
  data.parts.filter((p) => p.status === 'late').forEach((p) => lines.push(`- ${p.id}: ${p.vendor} · ${p.item} · ${p.jobId}`));
  lines.push('', 'Draft actions queued in this demo', ...data.activities.slice(0, 6).map((a) => `- ${a.text}`), '', 'All records are synthetic. No message has been sent, no accounting record changed, and no technician has been dispatched by this demo.'); return lines.join('\n');
}
export function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 500);
}
