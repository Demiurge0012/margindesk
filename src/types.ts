export type Area = 'cash' | 'estimates' | 'parts' | 'agreements' | 'dispatch';

export type JobStatus = 'completed' | 'in-progress' | 'parts-hold' | 'ready-to-schedule' | 'scheduled';
export interface Job {
  id: string; customer: string; site: string; description: string;
  amount: number; cost: number; status: JobStatus;
  completedOn?: string; invoiceId?: string;
  poRequired: boolean; poReceived: boolean; partPoId?: string; poReference?: string;
}
export type InvoiceStatus = 'draft' | 'sent' | 'reminder-queued' | 'paid';
export interface Invoice {
  id: string; jobId: string; customer: string; amount: number;
  dueOn: string; issuedOn?: string; status: InvoiceStatus; lastContactOn?: string; reminderQueuedOn?: string;
}
export interface Estimate {
  id: string; customer: string; title: string; amount: number;
  sentOn: string; lastContactOn: string;
  status: 'sent' | 'follow-up-queued' | 'won' | 'lost';
  requiredSkill?: string; followUpQueuedOn?: string;
}
export interface PartOrder {
  id: string; po: string; vendor: string; item: string; jobId: string;
  expectedOn: string; cost: number; status: 'late' | 'on-order' | 'received'; receivedOn?: string; requiredSkill?: string;
}
export interface Agreement {
  id: string; customer: string; renewalOn: string; revenue: number;
  laborHours: number; hourlyCost: number; partsCost: number; travelCost: number; emergencyCost: number;
  status: 'active' | 'review-queued';
}
export interface Technician { id: string; name: string; skills: string[]; color: string; }
export interface Appointment {
  id: string; techId: string; jobId: string; title: string; location: string;
  startHour: number; endHour: number; windowEndHour?: number;
}
export interface DispatchRequest {
  id: string; jobId?: string; customer: string; title: string; location: string;
  requiredSkill: string; estimatedHours: number; travelMinutes: number; dueHour: number; planningReview?: boolean;
}
export interface Activity { id: string; area: Area; text: string; at: string; }
export interface PlanningDetails { site: string; estimatedCost: number; requiredSkill: string; estimatedHours: number; travelMinutes: number; dueHour: number; poRequired: boolean; poReceived: boolean; poReference: string; }
export interface ShopData {
  version: 1;
  jobs: Job[]; invoices: Invoice[]; estimates: Estimate[]; parts: PartOrder[];
  agreements: Agreement[]; technicians: Technician[]; appointments: Appointment[];
  dispatchQueue: DispatchRequest[]; activities: Activity[];
  draftOverrides?: Record<string, string>;
}
export interface DraftMessage {
  title: string; recipient: string; subject: string; body: string;
  actionLabel: string; kind: 'po' | 'invoice' | 'reminder' | 'estimate' | 'agreement';
}
export const AREA_LABELS: Record<Area, string> = {
  cash: 'Cash & closeout', estimates: 'Estimate follow-up', parts: 'Parts & purchasing',
  agreements: 'Agreement margin', dispatch: 'Dispatch exceptions',
};
