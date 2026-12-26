import type { ShopData } from './types';

export const DEMO_TODAY = '2026-12-26';
export const DEMO_NOW_HOUR = 10;

export const demoData: ShopData = {
  version: 1,
  jobs: [
    { id: 'JOB-2381', customer: 'Eastside Grocers', site: 'Market Street store', description: 'Rack 2 capacity repair', amount: 12840, cost: 7320, status: 'completed', completedOn: '2026-12-24', poRequired: true, poReceived: false },
    { id: 'JOB-2378', customer: 'Riverside Prep Kitchen', site: 'Main production kitchen', description: 'Walk-in compressor replacement', amount: 4200, cost: 2310, status: 'completed', completedOn: '2026-12-23', poRequired: false, poReceived: false },
    { id: 'JOB-2382', customer: 'Northside Market', site: 'Annandale store', description: 'Freezer evaporator fan repair', amount: 3860, cost: 2070, status: 'parts-hold', poRequired: true, poReceived: true, partPoId: 'PO-771' },
    { id: 'JOB-2379', customer: 'Grove Medical', site: 'West clinic', description: 'RTU blower and contactor repair', amount: 6850, cost: 3140, status: 'completed', completedOn: '2026-12-22', invoiceId: 'INV-1051', poRequired: true, poReceived: true },
  ],
  invoices: [
    { id: 'INV-1048', jobId: 'JOB-2355', customer: 'Eastside Grocers', amount: 8760, dueOn: '2026-12-10', issuedOn: '2026-11-25', status: 'sent', lastContactOn: '2026-12-10' },
    { id: 'INV-1051', jobId: 'JOB-2379', customer: 'Grove Medical', amount: 6850, dueOn: '2026-12-18', issuedOn: '2026-12-03', status: 'sent', lastContactOn: '2026-12-12' },
    { id: 'INV-1054', jobId: 'JOB-2367', customer: 'Hartley Foods', amount: 9320, dueOn: '2026-12-29', issuedOn: '2026-12-14', status: 'sent' },
  ],
  estimates: [
    { id: 'EST-882', customer: 'Eastside Grocers', title: 'Case lineup controls retrofit', amount: 14850, requiredSkill: 'Controls', sentOn: '2026-12-10', lastContactOn: '2026-12-10', status: 'sent' },
    { id: 'EST-879', customer: 'Hartley Foods', title: 'Walk-in box replacement', amount: 6400, requiredSkill: 'Refrigeration', sentOn: '2026-12-16', lastContactOn: '2026-12-19', status: 'sent' },
    { id: 'EST-887', customer: 'Grove Medical', title: 'Two rooftop unit replacements', amount: 23280, requiredSkill: 'HVAC', sentOn: '2026-12-22', lastContactOn: '2026-12-22', status: 'sent' },
  ],
  parts: [
    { id: 'PO-771', po: 'VP-44218', vendor: 'United Refrigeration', item: 'EC evaporator fan motor', jobId: 'JOB-2382', expectedOn: '2026-12-22', cost: 1280, status: 'late', requiredSkill: 'Refrigeration' },
    { id: 'PO-772', po: 'VP-44231', vendor: 'Ferguson HVAC', item: 'Three thermal expansion valves', jobId: 'JOB-2384', expectedOn: '2026-12-29', cost: 642, status: 'on-order', requiredSkill: 'Refrigeration' },
    { id: 'PO-773', po: 'VP-44235', vendor: 'Johnstone Supply', item: 'Low-pressure transducer, 0–500 psi', jobId: 'JOB-2385', expectedOn: '2026-12-24', cost: 218, status: 'late', requiredSkill: 'Refrigeration' },
  ],
  agreements: [
    { id: 'AGR-102', customer: 'Mercer Cold Storage', renewalOn: '2027-01-15', revenue: 24000, laborHours: 148, hourlyCost: 82, partsCost: 4120, travelCost: 1650, emergencyCost: 1900, status: 'active' },
    { id: 'AGR-103', customer: 'Riverside Prep Kitchen', renewalOn: '2027-01-08', revenue: 11800, laborHours: 82, hourlyCost: 82, partsCost: 4260, travelCost: 1260, emergencyCost: 1576, status: 'active' },
    { id: 'AGR-101', customer: 'Northside Market', renewalOn: '2027-03-01', revenue: 26400, laborHours: 105, hourlyCost: 82, partsCost: 1730, travelCost: 1480, emergencyCost: 800, status: 'active' },
    { id: 'AGR-104', customer: 'Grove Medical', renewalOn: '2027-02-01', revenue: 18200, laborHours: 105, hourlyCost: 82, partsCost: 3220, travelCost: 1250, emergencyCost: 1030, status: 'active' },
  ],
  technicians: [
    { id: 'TECH-1', name: 'Luis', skills: ['Refrigeration', 'Controls'], color: '#729885' },
    { id: 'TECH-2', name: 'Sam', skills: ['HVAC', 'Airflow'], color: '#9c8ab5' },
    { id: 'TECH-3', name: 'Taylor', skills: ['Refrigeration', 'Electrical'], color: '#bf8c65' },
    { id: 'TECH-4', name: 'Casey', skills: ['HVAC', 'Controls'], color: '#7292a7' },
  ],
  appointments: [
    { id: 'APT-1', techId: 'TECH-1', jobId: 'JOB-2373', title: 'Rack 1 oil circuit repair', location: 'Newark', startHour: 8, endHour: 11.5, windowEndHour: 12 },
    { id: 'APT-2', techId: 'TECH-1', jobId: 'JOB-2376', title: 'Walk-in PM and verification', location: 'Kearny', startHour: 13, endHour: 15 },
    { id: 'APT-3', techId: 'TECH-2', jobId: 'JOB-2370', title: 'RTU heating diagnosis', location: 'Clifton', startHour: 8, endHour: 12.5, windowEndHour: 11 },
    { id: 'APT-4', techId: 'TECH-3', jobId: 'JOB-2375', title: 'Case circuit electrical check', location: 'Montclair', startHour: 9, endHour: 16 },
    { id: 'APT-5', techId: 'TECH-4', jobId: 'JOB-2371', title: 'Controls commissioning', location: 'Wayne', startHour: 8, endHour: 12 },
  ],
  dispatchQueue: [
    { id: 'REQ-44', customer: 'Hartley Foods', title: 'Walk-in warming; refrigeration required', location: 'East Orange', requiredSkill: 'Refrigeration', estimatedHours: 2, travelMinutes: 25, dueHour: 14 },
    { id: 'REQ-45', customer: 'Grove Medical', title: 'BAS communication fault', location: 'Passaic', requiredSkill: 'Controls', estimatedHours: 1.5, travelMinutes: 35, dueHour: 16 },
  ],
  activities: [
    { id: 'ACT-3', area: 'cash', text: 'INV-1051 became overdue; no follow-up queued.', at: '2026-12-26T09:00:00' },
    { id: 'ACT-2', area: 'parts', text: 'Vendor expected date passed for PO-771.', at: '2026-12-26T08:15:00' },
    { id: 'ACT-1', area: 'dispatch', text: 'Hartley Foods refrigeration call is unassigned.', at: '2026-12-26T07:45:00' },
  ],
};
