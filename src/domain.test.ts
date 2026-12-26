import { describe, expect, it } from 'vitest';
import { agreementAnalysis, approveInvoice, assignDispatch, buildOwnerDigest, getMetrics, jobBlocker, markEstimateWon, markPoRequested, prepareInvoice, queueAgreementReview, queueEstimateFollowup, queueInvoiceReminder, receivePart, recommendDispatch } from './domain';
import { demoData } from './demo';
import type { ShopData } from './types';

const fresh = (): ShopData => structuredClone(demoData);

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
});

describe('cash closeout', () => {
  it('prepares a ready invoice without discarding job information', () => {
    const original = fresh(); const data = prepareInvoice(original, 'JOB-2378');
    expect(data.invoices.find((i) => i.jobId === 'JOB-2378')).toMatchObject({ amount: 4200, status: 'draft', id: 'INV-1055' });
    expect(jobBlocker(data.jobs.find((j) => j.id === 'JOB-2378')!, data.parts)).toBeNull();
    expect(data.jobs.find((j) => j.id === 'JOB-2378')).toMatchObject({ cost: 2310, status: 'completed' });
    expect(original.jobs.find((j) => j.id === 'JOB-2378')!.invoiceId).toBeUndefined();
    expect(() => prepareInvoice(data, 'JOB-2378')).toThrow('not ready');
  });
  it('never auto-issues a prepared invoice; office approval is separate', () => {
    const draft = prepareInvoice(fresh(), 'JOB-2378');
    const issued = approveInvoice(draft, 'INV-1055');
    expect(issued.invoices.find((i) => i.id === 'INV-1055')).toMatchObject({ status: 'sent', issuedOn: '2026-12-26' });
    expect(issued.activities[0].text).toContain('No accounting system was changed');
    expect(() => approveInvoice(issued, 'INV-1055')).toThrow('Only a draft');
  });
  it('blocks a completed job without a customer PO', () => {
    const data = fresh();
    expect(() => prepareInvoice(data, 'JOB-2381')).toThrow('Needs customer PO');
    const requested = markPoRequested(data, 'JOB-2381');
    expect(requested.jobs.find((j) => j.id === 'JOB-2381')!.poReceived).toBe(false);
    expect(requested.invoices).toHaveLength(data.invoices.length);
  });
  it('blocks invoicing while a required part remains outstanding', () => {
    const data = fresh(); data.jobs.find((j) => j.id === 'JOB-2382')!.status = 'completed';
    expect(() => prepareInvoice(data, 'JOB-2382')).toThrow('Blocked by PO-771');
  });
  it('queues an overdue reminder without changing the amount or marking it paid', () => {
    const data = queueInvoiceReminder(fresh(), 'INV-1048');
    expect(data.invoices.find((i) => i.id === 'INV-1048')).toMatchObject({ status: 'reminder-queued', amount: 8760 });
    expect(data.activities[0].text).toContain('nothing was sent');
  });
});

describe('estimates and linked workflow', () => {
  it('queues a follow-up but does not invent a won sale', () => {
    const data = queueEstimateFollowup(fresh(), 'EST-882');
    expect(data.estimates.find((e) => e.id === 'EST-882')!.status).toBe('follow-up-queued');
    expect(data.jobs.some((j) => j.id === 'JOB-882')).toBe(false);
  });
  it('moves an explicitly won estimate into jobs and dispatch planning', () => {
    const data = markEstimateWon(fresh(), 'EST-882');
    expect(data.jobs.find((j) => j.id === 'JOB-882')).toMatchObject({ amount: 14850, status: 'ready-to-schedule' });
    expect(data.dispatchQueue.find((q) => q.id === 'REQ-JOB-882')!.customer).toBe('Eastside Grocers');
    expect(data.estimates.find((e) => e.id === 'EST-882')!.status).toBe('won');
    expect(() => markEstimateWon(data, 'EST-882')).toThrow('no longer open');
  });
});

describe('parts and dispatch', () => {
  it('records receipt and unblocks the linked job into dispatch without duplicating requests', () => {
    const original = fresh(); const data = receivePart(original, 'PO-771');
    expect(data.parts.find((p) => p.id === 'PO-771')!.receivedOn).toBe('2026-12-26');
    expect(data.jobs.find((j) => j.id === 'JOB-2382')!.status).toBe('ready-to-schedule');
    expect(data.dispatchQueue.filter((q) => q.jobId === 'JOB-2382')).toHaveLength(1);
    expect(original.jobs.find((j) => j.id === 'JOB-2382')!.status).toBe('parts-hold');
    expect(() => receivePart(data, 'PO-771')).toThrow('already received');
  });
  it('assigns a recommended qualified technician and keeps an auditable appointment', () => {
    const data = receivePart(fresh(), 'PO-771'); const assigned = assignDispatch(data, 'REQ-JOB-2382');
    const recommendation = recommendDispatch(data.dispatchQueue.find((q) => q.id === 'REQ-JOB-2382')!, data.technicians, data.appointments);
    const appointment = assigned.appointments.find((a) => a.jobId === 'JOB-2382');
    expect(appointment).toMatchObject({ techId: recommendation.techId, startHour: recommendation.startHour, endHour: recommendation.finishHour });
    expect(assigned.dispatchQueue.some((q) => q.id === 'REQ-JOB-2382')).toBe(false);
    expect(assigned.activities[0].text).toContain('No technician was notified');
  });
  it('chooses a technician with the required skill', () => {
    const data = fresh(); const request = data.dispatchQueue.find((q) => q.id === 'REQ-45')!;
    expect(recommendDispatch(request, data.technicians, data.appointments).techId).toBe('TECH-4');
    expect(() => recommendDispatch({ ...request, requiredSkill: 'Welding' }, data.technicians, data.appointments)).toThrow('No technician has the Welding skill.');
  });
});

describe('agreement economics', () => {
  it('reconciles labor, parts, travel, and emergency costs', () => {
    const data = fresh(); const mercedes = agreementAnalysis(data.agreements.find((a) => a.id === 'AGR-102')!);
    expect(mercedes.cost).toBe(19806); expect(mercedes.marginPercent).toBe(17.5); expect(mercedes.targetPrice).toBe(30500);
    expect(agreementAnalysis(data.agreements.find((a) => a.id === 'AGR-103')!)).toMatchObject({ cost: 13820, marginPercent: -17.1, targetPrice: 21300 });
  });
  it('does not raise a healthy agreement price or change revenue by queuing a review', () => {
    const healthy = agreementAnalysis(fresh().agreements.find((a) => a.id === 'AGR-101')!);
    expect(healthy.targetPrice).toBe(26400);
    const reviewed = queueAgreementReview(fresh(), 'AGR-103');
    expect(reviewed.agreements.find((a) => a.id === 'AGR-103')).toMatchObject({ revenue: 11800, status: 'review-queued' });
    expect(reviewed.activities[0].text).toContain('nothing was sent');
  });
  it('rejects impossible target margins', () => {
    const agreement = fresh().agreements[0];
    expect(() => agreementAnalysis(agreement, 0)).toThrow('between 0 and 100');
    expect(() => agreementAnalysis(agreement, 1)).toThrow('between 0 and 100');
  });
});
