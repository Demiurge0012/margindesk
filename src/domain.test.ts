import { describe, expect, it } from 'vitest';
import { agreementAnalysis, approveInvoice, assignDispatch, buildOwnerDigest, confirmDispatchPlanning, draftInvoice, getMetrics, jobBlocker, markEstimateWon, markPoRequested, money, prepareInvoice, queueAgreementReview, queueEstimateFollowup, queueInvoiceReminder, receivePart, recommendDispatch, recordCustomerPo } from './domain';
import { demoData } from './demo';
import type { PlanningDetails, ShopData } from './types';

const fresh = (): ShopData => structuredClone(demoData);
const planning: PlanningDetails = { site: 'Route 46 warehouse', estimatedCost: 5400, requiredSkill: 'Controls', estimatedHours: 4, travelMinutes: 30, dueHour: 17, poRequired: true, poReceived: false, poReference: '' };

describe('owner metrics', () => {
  it('ties money totals directly to synthetic records', () => {
    const m = getMetrics(fresh());
    expect(m.openAr).toBe(24930); expect(m.overdueAr).toBe(15610);
    expect(m.readyToInvoice).toBe(4200); expect(m.openEstimates).toBe(44530);
    expect(m.lateParts).toBe(2); expect(m.lateDispatch).toBe(1);
    expect(m.agreementUplift).toBe(19600);
  });
  it('labels external actions as simulated in the owner briefing', () => {
    const digest = buildOwnerDigest(fresh());
    expect(digest).toContain('Synthetic demo'); expect(digest).toContain('No message has been sent');
    expect(digest).toContain('no accounting record changed'); expect(digest).toContain('JOB-2381');
  });
  it('does not hide cents from monetary amounts', () => {
    expect(money(4200.49)).toBe('$4,200.49'); expect(money(4200)).toBe('$4,200');
  });
});

describe('cash closeout', () => {
  it('prepares a ready invoice without discarding job information', () => {
    const original = fresh(); const data = prepareInvoice(original, 'JOB-2378');
    expect(draftInvoice(original.jobs.find((job) => job.id === 'JOB-2378')!).actionLabel).toBe('Create draft invoice');
    expect(draftInvoice(data.jobs.find((job) => job.id === 'JOB-2378')!).actionLabel).toBe('Record invoice as issued');
    expect(getMetrics(data).draftApprovals).toBe(1); expect(getMetrics(data).actionCount).toBe(getMetrics(original).actionCount);
    expect(buildOwnerDigest(data)).toContain('INV-1055 for JOB-2378: draft invoice; office approval required');
    expect(data.invoices.find((invoice) => invoice.jobId === 'JOB-2378')).toMatchObject({ amount: 4200, status: 'draft', id: 'INV-1055' });
    expect(jobBlocker(data.jobs.find((job) => job.id === 'JOB-2378')!, data.parts)).toBeNull();
    expect(data.jobs.find((job) => job.id === 'JOB-2378')).toMatchObject({ cost: 2310, status: 'completed' });
    expect(original.jobs.find((job) => job.id === 'JOB-2378')!.invoiceId).toBeUndefined();
    expect(() => prepareInvoice(data, 'JOB-2378')).toThrow('not ready');
  });
  it('never auto-issues a prepared invoice; office approval is separate', () => {
    const draft = prepareInvoice(fresh(), 'JOB-2378'); const issued = approveInvoice(draft, 'INV-1055');
    expect(issued.invoices.find((invoice) => invoice.id === 'INV-1055')).toMatchObject({ status: 'sent', issuedOn: '2026-12-26' });
    expect(issued.activities[0].text).toContain('No accounting system was changed');
    expect(() => approveInvoice(issued, 'INV-1055')).toThrow('Only a draft');
  });
  it('records a supplied customer PO without queuing a fake receipt, then permits invoice approval', () => {
    const data = fresh();
    expect(() => prepareInvoice(data, 'JOB-2381')).toThrow('Needs customer PO');
    const requested = markPoRequested(data, 'JOB-2381');
    expect(requested.jobs.find((job) => job.id === 'JOB-2381')!.poReceived).toBe(false);
    expect(requested.invoices).toHaveLength(data.invoices.length);
    expect(() => recordCustomerPo(requested, 'JOB-2381', '   ')).toThrow('reference');
    const received = recordCustomerPo(requested, 'JOB-2381', 'CUSTOMER-PO-415');
    expect(received.jobs.find((job) => job.id === 'JOB-2381')).toMatchObject({ poReceived: true, poReference: 'CUSTOMER-PO-415' });
    const draft = prepareInvoice(received, 'JOB-2381');
    expect(approveInvoice(draft, 'INV-1055').invoices.find((invoice) => invoice.id === 'INV-1055')!.status).toBe('sent');
    expect(data.jobs.find((job) => job.id === 'JOB-2381')!.poReceived).toBe(false);
  });
  it('blocks invoicing while a required part remains outstanding', () => {
    const data = fresh(); data.jobs.find((job) => job.id === 'JOB-2382')!.status = 'completed';
    expect(() => prepareInvoice(data, 'JOB-2382')).toThrow('Blocked by PO-771');
  });
  it('queues a reminder without changing the customer-contact date, amount, or paid state', () => {
    const data = queueInvoiceReminder(fresh(), 'INV-1048');
    expect(data.invoices.find((invoice) => invoice.id === 'INV-1048')).toMatchObject({ status: 'reminder-queued', amount: 8760, lastContactOn: '2026-12-10', reminderQueuedOn: '2026-12-26' });
    expect(data.activities[0].text).toContain('nothing was sent');
  });
});

describe('estimates and linked workflow', () => {
  it('queues a follow-up without inventing either customer contact or a won sale', () => {
    const data = queueEstimateFollowup(fresh(), 'EST-882');
    expect(data.estimates.find((estimate) => estimate.id === 'EST-882')).toMatchObject({ status: 'follow-up-queued', lastContactOn: '2026-12-10', followUpQueuedOn: '2026-12-26' });
    expect(data.jobs.some((job) => job.id === 'JOB-882')).toBe(false);
    expect(getMetrics(data).actionCount).toBe(getMetrics(fresh()).actionCount);
  });
  it('marks an accepted estimate won but requires verified planning before scheduling', () => {
    const data = markEstimateWon(fresh(), 'EST-882');
    expect(data.jobs.find((job) => job.id === 'JOB-882')).toMatchObject({ amount: 14850, status: 'ready-to-schedule', poRequired: true, poReceived: false });
    expect(data.dispatchQueue.find((request) => request.id === 'REQ-JOB-882')).toMatchObject({ customer: 'Eastside Grocers', requiredSkill: 'Controls', planningReview: true });
    expect(data.estimates.find((estimate) => estimate.id === 'EST-882')!.status).toBe('won');
    expect(() => assignDispatch(data, 'REQ-JOB-882')).toThrow('Confirm site, skill, cost, and PO details');
    expect(() => markEstimateWon(data, 'EST-882')).toThrow('no longer open');
  });
  it('keeps the Controls requirement through acceptance, planning review, and assignment', () => {
    const busyControlsTech = assignDispatch(fresh(), 'REQ-45');
    const accepted = markEstimateWon(busyControlsTech, 'EST-882');
    const reviewed = confirmDispatchPlanning(accepted, 'REQ-JOB-882', planning);
    const request = reviewed.dispatchQueue.find((item) => item.id === 'REQ-JOB-882')!;
    expect(request).toMatchObject({ planningReview: false, requiredSkill: 'Controls', location: 'Route 46 warehouse' });
    expect(recommendDispatch(request, reviewed.technicians, reviewed.appointments).techId).not.toBe('TECH-2');
    const assigned = assignDispatch(reviewed, 'REQ-JOB-882');
    expect(assigned.jobs.find((job) => job.id === 'JOB-882')).toMatchObject({ cost: 5400, site: 'Route 46 warehouse', status: 'scheduled', poRequired: true, poReceived: false });
    expect(assigned.appointments.find((appointment) => appointment.jobId === 'JOB-882')!.techId).not.toBe('TECH-2');
  });
  it.each([
    [{ ...planning, site: '' }, 'job site'],
    [{ ...planning, estimatedCost: Number.NaN }, 'cost'],
    [{ ...planning, requiredSkill: 'Unverified' }, 'skill'],
    [{ ...planning, estimatedHours: 0 }, 'hours'],
    [{ ...planning, travelMinutes: -1 }, 'Travel'],
    [{ ...planning, dueHour: 25 }, 'window'],
    [{ ...planning, poReceived: true }, 'reference'],
  ])('rejects unverified planning details without changing the workspace', (details, message) => {
    const data = markEstimateWon(fresh(), 'EST-882');
    expect(() => confirmDispatchPlanning(data, 'REQ-JOB-882', details)).toThrow(message);
    expect(data.dispatchQueue.find((request) => request.id === 'REQ-JOB-882')!.planningReview).toBe(true);
  });
  it('requires review when a legacy part record has no recorded skill', () => {
    const original = fresh(); delete original.parts[1].requiredSkill;
    original.jobs.unshift({ id: 'JOB-2384', customer: 'Test Market', site: 'Test store', description: 'Expansion valve repair', amount: 3000, cost: 1200, status: 'parts-hold', poRequired: true, poReceived: true, partPoId: 'PO-772' });
    const data = receivePart(original, 'PO-772');
    expect(data.dispatchQueue.find((request) => request.jobId === 'JOB-2384')).toMatchObject({ requiredSkill: 'Skill to be confirmed', planningReview: true });
    expect(() => assignDispatch(data, 'REQ-JOB-2384')).toThrow('Confirm');
  });
});

describe('parts and dispatch', () => {
  it('records receipt and unblocks the linked job into dispatch without duplicating requests', () => {
    const original = fresh(); const data = receivePart(original, 'PO-771');
    expect(data.parts.find((part) => part.id === 'PO-771')!.receivedOn).toBe('2026-12-26');
    expect(data.jobs.find((job) => job.id === 'JOB-2382')!.status).toBe('ready-to-schedule');
    expect(data.dispatchQueue.filter((request) => request.jobId === 'JOB-2382')).toHaveLength(1);
    expect(original.jobs.find((job) => job.id === 'JOB-2382')!.status).toBe('parts-hold');
    expect(() => receivePart(data, 'PO-771')).toThrow('already received');
  });
  it('assigns a recommended qualified technician and keeps an auditable appointment', () => {
    const data = receivePart(fresh(), 'PO-771'); const assigned = assignDispatch(data, 'REQ-JOB-2382');
    const recommendation = recommendDispatch(data.dispatchQueue.find((request) => request.id === 'REQ-JOB-2382')!, data.technicians, data.appointments);
    const appointment = assigned.appointments.find((item) => item.jobId === 'JOB-2382');
    expect(appointment).toMatchObject({ techId: recommendation.techId, startHour: recommendation.startHour, endHour: recommendation.finishHour });
    expect(assigned.dispatchQueue.some((request) => request.id === 'REQ-JOB-2382')).toBe(false);
    expect(assigned.activities[0].text).toContain('No technician was notified');
  });
  it('chooses a technician with the required skill and exposes a missed requested finish', () => {
    const data = fresh(); const request = data.dispatchQueue.find((item) => item.id === 'REQ-45')!;
    expect(recommendDispatch(request, data.technicians, data.appointments).techId).toBe('TECH-4');
    const urgent = data.dispatchQueue.find((item) => item.id === 'REQ-44')!;
    const recommendation = recommendDispatch(urgent, data.technicians, data.appointments);
    expect(recommendation.finishHour).toBeGreaterThan(urgent.dueHour); expect(recommendation.overtime).toBe(true);
    expect(() => recommendDispatch({ ...request, requiredSkill: 'Welding' }, data.technicians, data.appointments)).toThrow('No technician has the Welding skill.');
  });
});

describe('agreement economics', () => {
  it('reconciles labor, parts, travel, and emergency costs', () => {
    const data = fresh(); const mercedes = agreementAnalysis(data.agreements.find((agreement) => agreement.id === 'AGR-102')!);
    expect(mercedes.cost).toBe(19806); expect(mercedes.marginPercent).toBe(17.5); expect(mercedes.targetPrice).toBe(30500);
    expect(agreementAnalysis(data.agreements.find((agreement) => agreement.id === 'AGR-103')!)).toMatchObject({ cost: 13820, marginPercent: -17.1, targetPrice: 21300 });
  });
  it('does not raise a healthy agreement price or change revenue by queuing a review', () => {
    const healthy = agreementAnalysis(fresh().agreements.find((agreement) => agreement.id === 'AGR-101')!);
    expect(healthy.targetPrice).toBe(26400);
    const reviewed = queueAgreementReview(fresh(), 'AGR-103');
    expect(reviewed.agreements.find((agreement) => agreement.id === 'AGR-103')).toMatchObject({ revenue: 11800, status: 'review-queued' });
    expect(reviewed.activities[0].text).toContain('nothing was sent');
  });
  it('rejects impossible target margins', () => {
    const agreement = fresh().agreements[0];
    expect(() => agreementAnalysis(agreement, 0)).toThrow('between 0 and 100');
    expect(() => agreementAnalysis(agreement, 1)).toThrow('between 0 and 100');
  });
});
